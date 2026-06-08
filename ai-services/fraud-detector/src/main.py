"""
PUSHAPKA AI Fraud Detection Engine
Real-time fraud detection using ML models and rule-based signals.
"""

import asyncio
import json
import logging
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

import numpy as np
from aiokafka import AIOKafkaConsumer, AIOKafkaProducer
from fastapi import FastAPI, BackgroundTasks
from pydantic import BaseModel
from redis.asyncio import Redis

from src.models.fraud_model import FraudModel
from src.rules.rule_engine import RuleEngine
from src.services.risk_scorer import RiskScorer

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("PUSHAPKA.fraud-detector")


class FraudAnalysisRequest(BaseModel):
    event_type: str
    user_id: str
    session_id: Optional[str] = None
    ride_id: Optional[str] = None
    ip_address: Optional[str] = None
    device_id: Optional[str] = None
    device_fingerprint: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    amount: Optional[float] = None
    payment_method: Optional[str] = None
    metadata: dict = {}
    timestamp: str = ""


class FraudResult(BaseModel):
    user_id: str
    event_type: str
    risk_level: str
    risk_score: float
    signals: list[str]
    action: str
    reason: str
    timestamp: str


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.redis = Redis.from_url(os.getenv("REDIS_URL", "redis://localhost:6379"), decode_responses=True)
    app.state.fraud_model = FraudModel()
    app.state.rule_engine = RuleEngine()
    app.state.risk_scorer = RiskScorer(app.state.redis, app.state.fraud_model, app.state.rule_engine)

    app.state.kafka_producer = AIOKafkaProducer(
        bootstrap_servers=os.getenv("KAFKA_BROKERS", "localhost:9092"),
        value_serializer=lambda v: json.dumps(v).encode("utf-8"),
    )
    await app.state.kafka_producer.start()

    consumer_task = asyncio.create_task(consume_events(app))
    logger.info("Fraud Detector ready")
    yield

    consumer_task.cancel()
    await app.state.kafka_producer.stop()
    await app.state.redis.close()


app = FastAPI(title="PUSHAPKA Fraud Detector", version="1.0.0", lifespan=lifespan)


@app.post("/api/v1/fraud/analyze", response_model=FraudResult)
async def analyze_fraud(request: FraudAnalysisRequest, background_tasks: BackgroundTasks):
    result = await app.state.risk_scorer.score(request)

    background_tasks.add_task(persist_fraud_event, app, request, result)

    if result.risk_level in ("high", "critical", "blocked"):
        await app.state.kafka_producer.send_and_wait(
            "fraud.alert",
            value={
                "userId": request.user_id,
                "riskLevel": result.risk_level,
                "riskScore": result.risk_score,
                "eventType": request.event_type,
                "action": result.action,
                "signals": result.signals,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
        )

    return result


@app.get("/api/v1/fraud/user/{user_id}/risk")
async def get_user_risk(user_id: str):
    cached = await app.state.redis.get(f"fraud:risk:{user_id}")
    if cached:
        return json.loads(cached)
    return {"userId": user_id, "riskLevel": "low", "riskScore": 0.0}


@app.get("/health")
async def health():
    return {"status": "healthy", "service": "PUSHAPKA-fraud-detector"}


async def consume_events(app: FastAPI):
    consumer = AIOKafkaConsumer(
        "user.login", "payment.initiated", "ride.created",
        "wallet.topped_up", "user.registered",
        bootstrap_servers=os.getenv("KAFKA_BROKERS", "localhost:9092"),
        group_id="fraud-detector",
        value_deserializer=lambda v: json.loads(v.decode("utf-8")),
        auto_offset_reset="latest",
    )
    await consumer.start()

    try:
        async for msg in consumer:
            try:
                data = msg.value
                request = FraudAnalysisRequest(
                    event_type=msg.topic.replace(".", "_"),
                    user_id=data.get("userId", ""),
                    session_id=data.get("sessionId"),
                    ride_id=data.get("rideId"),
                    ip_address=data.get("deviceInfo", {}).get("ip") if "deviceInfo" in data else None,
                    device_id=data.get("deviceInfo", {}).get("deviceId") if "deviceInfo" in data else None,
                    amount=data.get("amount"),
                    payment_method=data.get("paymentMethod"),
                    metadata=data,
                    timestamp=data.get("timestamp", ""),
                )
                result = await app.state.risk_scorer.score(request)
                await persist_fraud_event(app, request, result)
            except Exception as e:
                logger.error(f"Error processing fraud event: {e}")
    finally:
        await consumer.stop()


async def persist_fraud_event(app: FastAPI, request: FraudAnalysisRequest, result: FraudResult):
    try:
        async with app.state.redis.pipeline() as pipe:
            await pipe.setex(
                f"fraud:risk:{request.user_id}",
                3600,
                json.dumps({"userId": request.user_id, "riskLevel": result.risk_level, "riskScore": result.risk_score}),
            )
            await pipe.execute()
    except Exception as e:
        logger.error(f"Failed to persist fraud event: {e}")

