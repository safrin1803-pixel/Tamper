from pydantic import BaseModel

class TamperAlert(BaseModel):
    id: str
    device_id: str
    event: str
    severity: str # critical, warning, normal
    trust_score: float
    status: str # BLOCKED, SUSPICIOUS, TRUSTED
    action_taken: str
    time: str
    date: str
    acknowledged: bool = False
