"""
PUSHAPKA AI Safety Monitor
Silent AI safety monitoring system for real-time incident detection.
Monitors: crash detection, scream detection, route deviation, driver fatigue, speed violations.
"""

import asyncio
import json
import logging
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

import httpx
import numpy as np
from aiokafka import AIOKafkaConsumer, AIOKafkaProducer
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from redis.asyncio import Redis

from src.detectors.crash_detector import CrashDetector
from src.detectors.scream_detector import ScreamDetector
from src.detectors.fatigue_detector import FatigueDetector
from src.detectors.route_monitor import RouteMonitor
from src.detectors.speed_monitor import SpeedMonitor
from src.services.alert_service import AlertService
from src.services.emergency_service import EmergencyService

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("PUSHAPKA.safety-monitor")


class SafetyAnalysisRequest(BaseModel):
    ride_id: str
    vehicle_id: str
    driver_id: str
    customer_id: str
    telemetry: dict = Field(default_factory=dict)
    audio_features: Optional[dict] = None
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class SafetyResult(BaseModel):
    ride_id: str
    is_safe: bool
    alerts: list[dict]
    confidence: float
    timestamp: str


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting PUSHAPKA AI Safety Monitor...")

    app.state.redis = Redis.from_url(
        os.getenv("REDIS_URL", "redis://localhost:6379"),
        decode_responses=True,
    )

    app.state.crash_detector = CrashDetector()
    app.state.scream_detector = ScreamDetector()
    app.state.fatigue_detector = FatigueDetector()
    app.state.route_monitor = RouteMonitor()
    app.state.speed_monitor = SpeedMonitor()

    app.state.kafka_producer = AIOKafkaProducer(
        bootstrap_servers=os.getenv("KAFKA_BROKERS", "localhost:9092"),
        value_serializer=lambda v: json.dumps(v).encode("utf-8"),
    )
    await app.state.kafka_producer.start()

    app.state.alert_service = AlertService(app.state.redis, app.state.kafka_producer)
    app.state.emergency_service = EmergencyService(app.state.redis, app.state.kafka_producer)

    consumer_task = asyncio.create_task(consume_telemetry(app))
    logger.info("Safety Monitor ready")

    yield

    consumer_task.cancel()
    await app.state.kafka_producer.stop()
    await app.state.redis.close()
    logger.info("Safety Monitor shutdown complete")


app = FastAPI(
    title="PUSHAPKA AI Safety Monitor",
    description="Real-time AI-powered ride safety monitoring system",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/api/v1/safety/analyze", response_model=SafetyResult)
async def analyze_safety(request: SafetyAnalysisRequest, background_tasks: BackgroundTasks):
    result = await run_safety_analysis(app, request)

    if any(alert["severity"] in ("critical", "emergency") for alert in result.alerts):
        background_tasks.add_task(
            app.state.emergency_service.handle_emergency,
            result,
            request,
        )

    return result


@app.post("/api/v1/safety/sos")
async def trigger_sos(data: dict):
    """Manual SOS trigger from customer or driver"""
    ride_id = data.get("rideId")
    user_id = data.get("userId")
    location = data.get("location")

    if not ride_id or not user_id:
        raise HTTPException(status_code=400, detail="rideId and userId required")

    await app.state.emergency_service.trigger_emergency_response(
        ride_id=ride_id,
        user_id=user_id,
        alert_type="sos_triggered",
        severity="emergency",
        location=location,
        confidence=1.0,
    )

    return {"status": "SOS activated", "message": "Emergency services notified", "rideId": ride_id}


@app.get("/api/v1/safety/ride/{ride_id}/status")
async def get_ride_safety_status(ride_id: str):
    cached = await app.state.redis.get(f"safety:ride:{ride_id}")
    if not cached:
        return {"rideId": ride_id, "status": "no_data"}
    return json.loads(cached)


@app.get("/health")
async def health():
    return {"status": "healthy", "service": "PUSHAPKA-safety-monitor", "timestamp": datetime.now(timezone.utc).isoformat()}


async def consume_telemetry(app: FastAPI):
    """Consume real-time telemetry from Kafka and run safety analysis"""
    consumer = AIOKafkaConsumer(
        "ride.telemetry_events",
        "vehicle.alert.speeding",
        "vehicle.alert.engine_overheat",
        bootstrap_servers=os.getenv("KAFKA_BROKERS", "localhost:9092"),
        group_id="safety-monitor",
        value_deserializer=lambda v: json.loads(v.decode("utf-8")),
        auto_offset_reset="latest",
    )

    await consumer.start()
    logger.info("Kafka consumer started")

    try:
        async for msg in consumer:
            try:
                data = msg.value
                if msg.topic == "ride.telemetry_events" and data.get("rideId"):
                    request = SafetyAnalysisRequest(
                        ride_id=data.get("rideId", ""),
                        vehicle_id=data.get("vehicleId", ""),
                        driver_id=data.get("driverId", ""),
                        customer_id=data.get("customerId", ""),
                        telemetry=data,
                    )
                    result = await run_safety_analysis(app, request)

                    if result.alerts:
                        for alert in result.alerts:
                            if alert["severity"] in ("critical", "emergency"):
                                await app.state.emergency_service.handle_emergency(result, request)
                                break
            except Exception as e:
                logger.error(f"Error processing Kafka message: {e}")
    finally:
        await consumer.stop()


async def run_safety_analysis(app: FastAPI, request: SafetyAnalysisRequest) -> SafetyResult:
    alerts = []
    telemetry = request.telemetry

    # Crash Detection — uses accelerometer spikes + sudden speed drop
    if telemetry.get("accelerometerData") or telemetry.get("speedKmh") is not None:
        crash_result = app.state.crash_detector.analyze(telemetry)
        if crash_result["detected"]:
            alerts.append({
                "type": "crash_detected",
                "severity": "emergency",
                "confidence": crash_result["confidence"],
                "description": "Possible crash event detected",
                "data": crash_result,
            })

    # Scream/Distress Detection — from audio features
    if request.audio_features:
        scream_result = app.state.scream_detector.analyze(request.audio_features)
        if scream_result["detected"]:
            alerts.append({
                "type": "scream_detected",
                "severity": "critical" if scream_result["confidence"] > 0.85 else "warning",
                "confidence": scream_result["confidence"],
                "description": "Audio distress signal detected",
                "data": scream_result,
            })

    # Speed Violation
    if telemetry.get("speedKmh") is not None:
        speed_result = app.state.speed_monitor.analyze(telemetry)
        if speed_result["violation"]:
            alerts.append({
                "type": "speed_violation",
                "severity": "warning" if speed_result["speedKmh"] < 140 else "critical",
                "confidence": 1.0,
                "description": f"Vehicle exceeding speed limit: {speed_result['speedKmh']:.1f} km/h",
                "data": speed_result,
            })

    # Route Deviation
    if telemetry.get("latitude") and telemetry.get("longitude") and request.ride_id:
        route_result = await app.state.route_monitor.analyze(
            request.ride_id, telemetry["latitude"], telemetry["longitude"]
        )
        if route_result.get("deviated"):
            alerts.append({
                "type": "route_deviation",
                "severity": "warning" if route_result["deviationKm"] < 2 else "critical",
                "confidence": 0.9,
                "description": f"Vehicle deviated {route_result['deviationKm']:.1f} km from planned route",
                "data": route_result,
            })

    # Driver Fatigue Detection
    if telemetry.get("drivingPatternData"):
        fatigue_result = app.state.fatigue_detector.analyze(telemetry["drivingPatternData"])
        if fatigue_result["fatigued"]:
            alerts.append({
                "type": "driver_fatigue",
                "severity": "warning" if fatigue_result["confidence"] < 0.8 else "critical",
                "confidence": fatigue_result["confidence"],
                "description": "Driver fatigue indicators detected",
                "data": fatigue_result,
            })

    # Unusual Stop
    if telemetry.get("speedKmh", 0) == 0 and telemetry.get("duration_stationary_min", 0) > 10:
        if request.ride_id:
            alerts.append({
                "type": "unusual_stop",
                "severity": "warning",
                "confidence": 0.7,
                "description": f"Vehicle stopped for {telemetry.get('duration_stationary_min', 0)} minutes",
                "data": {"duration": telemetry.get("duration_stationary_min")},
            })

    is_safe = len([a for a in alerts if a["severity"] in ("critical", "emergency")]) == 0
    overall_confidence = 1.0 - (len(alerts) * 0.1)

    result = SafetyResult(
        ride_id=request.ride_id,
        is_safe=is_safe,
        alerts=alerts,
        confidence=max(overall_confidence, 0.0),
        timestamp=datetime.now(timezone.utc).isoformat(),
    )

    if request.ride_id:
        await app.state.redis.setex(
            f"safety:ride:{request.ride_id}",
            300,
            result.model_dump_json(),
        )

    if alerts:
        for alert in alerts:
            await app.state.alert_service.record_alert(
                ride_id=request.ride_id,
                vehicle_id=request.vehicle_id,
                user_id=request.customer_id,
                driver_id=request.driver_id,
                alert_type=alert["type"],
                severity=alert["severity"],
                confidence=alert["confidence"],
                location={"lat": telemetry.get("latitude"), "lng": telemetry.get("longitude")},
                raw_data=alert.get("data"),
            )

    return result

