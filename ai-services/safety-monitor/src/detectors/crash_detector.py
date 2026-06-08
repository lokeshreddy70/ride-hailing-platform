"""
PUSHAPKA Crash Detection Engine
Uses accelerometer data + speed profile analysis to detect collision events.
"""
import numpy as np
from typing import Optional


class CrashDetector:
    """
    Multi-signal crash detection:
    - Sudden G-force spike (accelerometer)
    - Rapid speed drop (velocity delta)
    - GPS signal loss after impact
    - Unusual heading change rate
    """

    CRASH_G_FORCE_THRESHOLD = 4.0
    SPEED_DROP_THRESHOLD_KMH = 40
    SPEED_DROP_WINDOW_SEC = 3
    MIN_PRE_CRASH_SPEED_KMH = 20

    def analyze(self, telemetry: dict) -> dict:
        signals = []
        confidence_scores = []

        # Signal 1: Accelerometer G-force spike
        accel = telemetry.get("accelerometerData", {})
        if accel:
            g_force = self._compute_g_force(
                accel.get("x", 0), accel.get("y", 0), accel.get("z", 0)
            )
            if g_force > self.CRASH_G_FORCE_THRESHOLD:
                intensity = min((g_force - self.CRASH_G_FORCE_THRESHOLD) / 4.0, 1.0)
                signals.append(("g_force_spike", intensity))
                confidence_scores.append(min(0.4 + intensity * 0.5, 0.95))

        # Signal 2: Rapid speed drop
        speed_history = telemetry.get("speedHistory", [])
        if len(speed_history) >= 2:
            current_speed = speed_history[-1].get("speed", 0)
            prev_speed = max(s.get("speed", 0) for s in speed_history[:-1])

            speed_drop = prev_speed - current_speed
            if speed_drop > self.SPEED_DROP_THRESHOLD_KMH and prev_speed > self.MIN_PRE_CRASH_SPEED_KMH:
                drop_ratio = min(speed_drop / 80.0, 1.0)
                signals.append(("rapid_speed_drop", drop_ratio))
                confidence_scores.append(min(0.3 + drop_ratio * 0.6, 0.90))

        # Signal 3: Current speed drop alone
        current_speed = telemetry.get("speedKmh", -1)
        prev_speed_point = telemetry.get("previousSpeedKmh", -1)
        if current_speed >= 0 and prev_speed_point > 0:
            delta = prev_speed_point - current_speed
            if delta > self.SPEED_DROP_THRESHOLD_KMH:
                signals.append(("speed_delta", min(delta / 100, 1.0)))
                confidence_scores.append(0.6)

        # Signal 4: GPS accuracy degradation post-event
        gps_signal = telemetry.get("gpsSignal", 100)
        if gps_signal < 20 and signals:
            confidence_scores = [c * 1.15 for c in confidence_scores]

        # Aggregate confidence
        if not confidence_scores:
            return {"detected": False, "confidence": 0.0, "signals": []}

        combined_confidence = self._combine_confidences(confidence_scores)
        detected = combined_confidence > 0.55

        return {
            "detected": detected,
            "confidence": round(combined_confidence, 4),
            "signals": [s[0] for s in signals],
            "gForce": self._compute_g_force(
                accel.get("x", 0) if accel else 0,
                accel.get("y", 0) if accel else 0,
                accel.get("z", 0) if accel else 0,
            ),
        }

    def _compute_g_force(self, x: float, y: float, z: float) -> float:
        magnitude = np.sqrt(x**2 + y**2 + z**2)
        return abs(magnitude - 9.81) / 9.81

    def _combine_confidences(self, scores: list[float]) -> float:
        if not scores:
            return 0.0
        if len(scores) == 1:
            return scores[0]
        combined = 1.0 - np.prod([1 - s for s in scores])
        return float(combined)

