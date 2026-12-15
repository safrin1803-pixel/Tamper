from typing import List, Optional
from fastapi import APIRouter, HTTPException
from backend.database import acknowledge_alert_db, list_alerts
from backend.models.alert import TamperAlert

router = APIRouter(prefix="/api/alerts", tags=["Alerts"])


@router.get("", response_model=List[TamperAlert])
def get_alerts(severity: Optional[str] = None, device_id: Optional[str] = None):
    return list_alerts(severity=severity, device_id=device_id)


@router.post("/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: str):
    alert = acknowledge_alert_db(alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {"message": "Alert acknowledged", "alert": alert}
