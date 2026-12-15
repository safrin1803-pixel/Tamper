from pydantic import BaseModel
from typing import Optional


class EventLog(BaseModel):
    id: str
    date: str
    time: str
    device_id: str
    event: str
    severity: str  # critical, warning, normal
    trust_score: float
    action: str
    prev_hash: Optional[str] = None
    event_hash: Optional[str] = None
