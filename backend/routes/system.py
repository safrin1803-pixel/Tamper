import datetime
from fastapi import APIRouter
from backend.database import (
    append_event,
    get_settings_db,
    list_devices,
    update_device,
    update_settings_db,
    verify_event_chain,
)
from backend.services.trust_engine import trust_engine

router = APIRouter(prefix="/api", tags=["System"])


@router.get("/system/status")
def get_system_status():
    chain_status = verify_event_chain()
    devices = list_devices()
    return {
        "backend": "Online",
        "database": "SQLite Connected",
        "trust_evaluation_engine": "Active",
        "device_authentication": "HMAC-SHA256 Active",
        "monitoring_service": "Active",
        "alert_system": "Active",
        "audit_log_integrity": "Verified" if chain_status["valid"] else "Tampered",
        "total_devices": len(devices),
        "total_audit_events": chain_status["total_events"],
        "timestamp": datetime.datetime.now().isoformat(timespec="seconds"),
    }


@router.get("/settings")
def get_settings():
    return get_settings_db()


@router.put("/settings")
def update_settings(new_settings: dict):
    updated = update_settings_db(new_settings)
    if "trusted_threshold" in updated:
        trust_engine.trusted_threshold = float(updated["trusted_threshold"])
    if "suspicious_threshold" in updated:
        trust_engine.suspicious_threshold = float(updated["suspicious_threshold"])
    if "auto_block_enabled" in updated:
        trust_engine.auto_block_enabled = bool(updated["auto_block_enabled"])

    # Re-evaluate all devices under updated thresholds
    now_str = datetime.datetime.now().strftime("%d %b %Y | %I:%M:%S %p")
    for dev in list_devices():
        new_status, _, comm_allowed = trust_engine.evaluate_status(dev["trust_score"])
        if new_status != dev["status"] or comm_allowed != dev["communication_allowed"]:
            update_device(
                dev["device_id"],
                {
                    "status": new_status,
                    "communication_allowed": comm_allowed,
                    "last_updated": now_str,
                },
            )
            append_event(
                device_id=dev["device_id"],
                event=f"Policy Re-evaluation: Status updated to {new_status}",
                severity="warning" if new_status == "Suspicious" else ("critical" if new_status == "Blocked" else "normal"),
                trust_score=dev["trust_score"],
                action="Allowed" if comm_allowed else "Device Blocked",
            )

    return updated
