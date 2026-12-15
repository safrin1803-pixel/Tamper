from pydantic import BaseModel
from typing import List

class TrustBreakdown(BaseModel):
    device_id: str
    overall_trust_score: float
    status: str
    identity_score: float
    sensor_score: float
    network_score: float
    integrity_score: float
    explanation: str

class TrustHistoryPoint(BaseModel):
    time: str
    score: float
    event: str = "Normal Telemetry"

class TrustHistory(BaseModel):
    device_id: str
    history: List[TrustHistoryPoint]
