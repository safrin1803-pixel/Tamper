from typing import List, Optional
from fastapi import APIRouter
from backend.database import list_events, verify_event_chain
from backend.models.event import EventLog

router = APIRouter(prefix="/api/events", tags=["Events"])


@router.get("", response_model=List[EventLog])
def get_events(
    search: Optional[str] = None,
    device_id: Optional[str] = None,
    severity: Optional[str] = None,
):
    return list_events(search=search, device_id=device_id, severity=severity)


@router.get("/verify-integrity")
def verify_log_integrity():
    return verify_event_chain()
