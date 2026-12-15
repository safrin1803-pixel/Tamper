import datetime
import hmac
from typing import List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.database import (
    append_event,
    append_telemetry,
    append_trust_history,
    compute_device_hmac,
    consume_auth_challenge,
    create_alert,
    create_auth_challenge,
    create_device,
    get_device as db_get_device,
    get_device_history as db_get_device_history,
    get_device_telemetry as db_get_device_telemetry,
    list_devices,
    update_device,
)
from backend.models.device import (
    Device,
    DeviceCreate,
    IdentityChallengeResponse,
    IdentityVerifyRequest,
    SensorTelemetryRecord,
    SensorTelemetryRequest,
)
from backend.models.trust import TrustBreakdown, TrustHistory
from backend.services.trust_engine import trust_engine

router = APIRouter(prefix="/api/devices", tags=["Devices"])


class HardwareSignRequest(BaseModel):
    nonce: str


@router.get("", response_model=List[Device])
def get_devices(status: Optional[str] = None, search: Optional[str] = None):
    return list_devices(status=status, search=search)


@router.post("", response_model=Device)
def register_device(device_in: DeviceCreate):
    if db_get_device(device_in.device_id):
        raise HTTPException(status_code=400, detail="Device ID already exists")

    now = datetime.datetime.now()
    now_str = now.strftime("%d %b %Y")
    now_time = now.strftime("%d %b %Y | %I:%M:%S %p")

    trust_score = trust_engine.calculate_composite_score(100.0, 98.0, 96.0, 98.0)
    status, _, comm_allowed = trust_engine.evaluate_status(trust_score)

    new_device = create_device(
        {
            "device_id": device_in.device_id,
            "instrument_type": device_in.instrument_type,
            "sensor_id": device_in.sensor_id,
            "mac_address": device_in.mac_address,
            "ip_address": device_in.ip_address,
            "location": device_in.location,
            "registration_date": now_str,
            "last_updated": now_time,
            "trust_score": trust_score,
            "identity_score": 100.0,
            "sensor_score": 98.0,
            "network_score": 96.0,
            "integrity_score": 98.0,
            "status": status,
            "communication_allowed": comm_allowed,
            "identity_verified": True,
            "baseline_cal_factor": device_in.baseline_cal_factor,
            "enclosure_sealed": True,
        }
    )

    append_trust_history(
        device_in.device_id,
        now.strftime("%I:%M %p"),
        trust_score,
        "Device Registered & Key Provisioned",
    )

    append_event(
        device_id=device_in.device_id,
        event="Device Registered & HMAC Key Provisioned",
        severity="normal",
        trust_score=trust_score,
        action="Allowed",
        date_str=now_str,
        time_str=now.strftime("%I:%M:%S %p"),
    )

    return new_device


@router.get("/{device_id}", response_model=Device)
def get_device(device_id: str):
    dev = db_get_device(device_id)
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")
    return dev


@router.get("/{device_id}/trust", response_model=TrustBreakdown)
def get_device_trust_breakdown(device_id: str):
    dev = db_get_device(device_id)
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")
    explanation = trust_engine.generate_explanation(dev["trust_score"], dev["status"])
    return {
        "device_id": dev["device_id"],
        "overall_trust_score": dev["trust_score"],
        "status": dev["status"],
        "identity_score": dev["identity_score"],
        "sensor_score": dev["sensor_score"],
        "network_score": dev["network_score"],
        "integrity_score": dev["integrity_score"],
        "explanation": explanation,
    }


@router.get("/{device_id}/history", response_model=TrustHistory)
def get_device_trust_history(device_id: str):
    dev = db_get_device(device_id)
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")
    history = db_get_device_history(device_id)
    if not history:
        history = [{"time": "09:00 AM", "score": dev["trust_score"], "event": "Baseline"}]
    return {"device_id": device_id, "history": history}


@router.post("/{device_id}/challenge", response_model=IdentityChallengeResponse)
def issue_identity_challenge(device_id: str):
    dev = db_get_device(device_id)
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")
    nonce = create_auth_challenge(device_id, ttl_seconds=300)
    return {
        "device_id": device_id,
        "nonce": nonce,
        "expires_in_seconds": 300,
        "algorithm": "HMAC-SHA256",
        "signing_format": "{device_id}:{nonce}:{mac_address}:{sensor_id}",
    }


@router.post("/{device_id}/hardware-sign")
def hardware_sign_challenge(device_id: str, req: HardwareSignRequest):
    """Simulates the instrument's onboard secure element signing a nonce with its provisioned secret."""
    dev = db_get_device(device_id)
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")
    signature = compute_device_hmac(
        dev["device_secret"],
        device_id,
        req.nonce,
        dev["mac_address"],
        dev["sensor_id"],
    )
    return {
        "device_id": device_id,
        "mac_address": dev["mac_address"],
        "sensor_id": dev["sensor_id"],
        "signature": signature,
    }


@router.post("/{device_id}/verify-identity")
def verify_device_identity(device_id: str, req: IdentityVerifyRequest):
    dev = db_get_device(device_id)
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")

    now = datetime.datetime.now()
    now_str = now.strftime("%d %b %Y | %I:%M:%S %p")
    now_time = now.strftime("%I:%M:%S %p")
    now_date = now.strftime("%d %B %Y")

    nonce_ok, nonce_reason = consume_auth_challenge(device_id, req.nonce)
    expected_sig = compute_device_hmac(
        dev["device_secret"],
        device_id,
        req.nonce,
        dev["mac_address"],
        dev["sensor_id"],
    )

    mac_match = req.mac_address.strip().upper() == dev["mac_address"].strip().upper()
    sensor_match = req.sensor_id.strip() == dev["sensor_id"].strip()
    sig_match = hmac.compare_digest(expected_sig, req.signature.strip())

    verified = nonce_ok and mac_match and sensor_match and sig_match

    if verified:
        identity_score = 100.0
        composite = trust_engine.calculate_composite_score(
            identity_score,
            dev["sensor_score"],
            dev["network_score"],
            dev["integrity_score"],
        )
        status, action_msg, comm_allowed = trust_engine.evaluate_status(composite)
        updated = update_device(
            device_id,
            {
                "identity_score": identity_score,
                "identity_verified": True,
                "trust_score": composite,
                "status": status,
                "communication_allowed": comm_allowed,
                "last_updated": now_str,
            },
        )
        append_trust_history(device_id, now.strftime("%I:%M %p"), composite, "Identity Verified (HMAC-SHA256)")
        append_event(
            device_id=device_id,
            event="Cryptographic Identity Verified (HMAC-SHA256)",
            severity="normal",
            trust_score=composite,
            action="Allowed" if comm_allowed else "Blocked",
        )
        return {
            "verified": True,
            "reason": "Device MAC, Sensor ID, Nonce, and HMAC-SHA256 signature verified.",
            "device": updated,
        }

    # Verification failed -> determine exact failure reasons
    reasons = []
    if not nonce_ok:
        reasons.append(nonce_reason)
    if not mac_match:
        reasons.append(f"MAC address mismatch (received {req.mac_address})")
    if not sensor_match:
        reasons.append(f"Sensor ID mismatch (received {req.sensor_id})")
    if not sig_match:
        reasons.append("HMAC-SHA256 signature verification failed")

    reason_text = "; ".join(reasons)
    identity_score = 15.0
    integrity_score = min(float(dev["integrity_score"]), 35.0)
    composite = trust_engine.calculate_composite_score(
        identity_score,
        dev["sensor_score"],
        dev["network_score"],
        integrity_score,
    )
    status, action_msg, comm_allowed = trust_engine.evaluate_status(composite)
    updated = update_device(
        device_id,
        {
            "identity_score": identity_score,
            "integrity_score": integrity_score,
            "identity_verified": False,
            "trust_score": composite,
            "status": status,
            "communication_allowed": comm_allowed,
            "last_updated": now_str,
        },
    )
    append_trust_history(device_id, now.strftime("%I:%M %p"), composite, "Identity Verification Failed")
    create_alert(
        device_id=device_id,
        event=f"Device Identity Spoofing / Auth Failure: {reason_text}",
        severity="critical" if status == "Blocked" else "warning",
        trust_score=composite,
        status=status.upper(),
        action_taken=action_msg,
        time_str=now_time,
        date_str=now_date,
    )
    append_event(
        device_id=device_id,
        event=f"Identity Verification Failed ({reason_text})",
        severity="critical" if status == "Blocked" else "warning",
        trust_score=composite,
        action="Device Blocked" if not comm_allowed else "Warning",
    )
    return {
        "verified": False,
        "reason": reason_text,
        "device": updated,
    }


@router.get("/{device_id}/telemetry", response_model=List[SensorTelemetryRecord])
def get_telemetry(device_id: str, limit: int = 20):
    dev = db_get_device(device_id)
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")
    return get_device_telemetry(device_id, limit=limit)


@router.post("/{device_id}/telemetry")
def ingest_sensor_telemetry(device_id: str, req: SensorTelemetryRequest):
    dev = db_get_device(device_id)
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")

    now = datetime.datetime.now()
    now_str = now.strftime("%d %b %Y | %I:%M:%S %p")
    now_time = now.strftime("%I:%M:%S %p")
    now_date = now.strftime("%d %B %Y")

    # Enforce communication restriction if device is already blocked
    if not dev["communication_allowed"] or dev["status"] == "Blocked":
        append_event(
            device_id=device_id,
            event="Blocked Device Telemetry Attempt Rejected",
            severity="critical",
            trust_score=dev["trust_score"],
            action="Rejected (Device Blocked)",
        )
        raise HTTPException(
            status_code=403,
            detail="Device communication is BLOCKED. Restore communication before accepting telemetry.",
        )

    evaluation = trust_engine.evaluate_telemetry(
        device=dev,
        weight_kg=req.weight_kg,
        raw_adc=req.raw_adc,
        calibration_factor=req.calibration_factor,
        enclosure_open=req.enclosure_open,
        rtc_drift_ms=req.rtc_drift_ms,
        packet_latency_ms=req.packet_latency_ms,
        checksum_valid=req.checksum_valid,
    )

    updated = update_device(
        device_id,
        {
            "sensor_score": evaluation["sensor_score"],
            "network_score": evaluation["network_score"],
            "integrity_score": evaluation["integrity_score"],
            "trust_score": evaluation["trust_score"],
            "status": evaluation["status"],
            "communication_allowed": evaluation["communication_allowed"],
            "enclosure_sealed": not req.enclosure_open,
            "last_updated": now_str,
        },
    )

    telemetry_record = append_telemetry(
        {
            "device_id": device_id,
            "timestamp": now_str,
            "weight_kg": req.weight_kg,
            "raw_adc": req.raw_adc,
            "calibration_factor": req.calibration_factor,
            "enclosure_open": req.enclosure_open,
            "rtc_drift_ms": req.rtc_drift_ms,
            "packet_latency_ms": req.packet_latency_ms,
            "checksum_valid": req.checksum_valid,
            "anomaly_flags": evaluation["anomaly_flags"],
            "sensor_score": evaluation["sensor_score"],
            "trust_score": evaluation["trust_score"],
        }
    )

    flags_text = ", ".join(evaluation["anomaly_flags"]) if evaluation["anomaly_flags"] else "Telemetry Normal"
    append_trust_history(device_id, now.strftime("%I:%M %p"), evaluation["trust_score"], flags_text)

    if evaluation["status"] == "Blocked":
        create_alert(
            device_id=device_id,
            event=f"Sensor Tamper Detected: {flags_text}",
            severity="critical",
            trust_score=evaluation["trust_score"],
            status="BLOCKED",
            action_taken=evaluation["action_message"],
            time_str=now_time,
            date_str=now_date,
        )
        append_event(
            device_id=device_id,
            event=f"Sensor Tamper Detected ({flags_text})",
            severity="critical",
            trust_score=evaluation["trust_score"],
            action="Device Blocked",
        )
    elif evaluation["status"] == "Suspicious":
        create_alert(
            device_id=device_id,
            event=f"Sensor Anomaly Warning: {flags_text}",
            severity="warning",
            trust_score=evaluation["trust_score"],
            status="SUSPICIOUS",
            action_taken=evaluation["action_message"],
            time_str=now_time,
            date_str=now_date,
        )
        append_event(
            device_id=device_id,
            event=f"Sensor Anomaly ({flags_text})",
            severity="warning",
            trust_score=evaluation["trust_score"],
            action="Warning",
        )
    else:
        append_event(
            device_id=device_id,
            event=f"Sensor Telemetry Verified ({req.weight_kg:.3f} kg)",
            severity="normal",
            trust_score=evaluation["trust_score"],
            action="Allowed",
        )

    return {
        "device": updated,
        "telemetry": telemetry_record,
        "evaluation": evaluation,
    }


@router.post("/{device_id}/block")
def toggle_device_block(device_id: str):
    dev = db_get_device(device_id)
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")

    now = datetime.datetime.now()
    now_str = now.strftime("%d %b %Y | %I:%M:%S %p")

    if dev["status"] == "Blocked":
        identity_score = 95.0
        sensor_score = 92.0
        network_score = 94.0
        integrity_score = 90.0
        trust_score = trust_engine.calculate_composite_score(
            identity_score, sensor_score, network_score, integrity_score
        )
        updated = update_device(
            device_id,
            {
                "status": "Trusted",
                "trust_score": trust_score,
                "identity_score": identity_score,
                "sensor_score": sensor_score,
                "network_score": network_score,
                "integrity_score": integrity_score,
                "communication_allowed": True,
                "identity_verified": True,
                "enclosure_sealed": True,
                "last_updated": now_str,
            },
        )
        action_str = "Block Removed - Communication Restored"
        severity_str = "normal"
    else:
        trust_score = 20.0
        updated = update_device(
            device_id,
            {
                "status": "Blocked",
                "trust_score": trust_score,
                "communication_allowed": False,
                "last_updated": now_str,
            },
        )
        action_str = "Communication Restricted"
        severity_str = "critical"

    append_trust_history(device_id, now.strftime("%I:%M %p"), trust_score, action_str)
    append_event(
        device_id=device_id,
        event=f"Manual Admin Action: {action_str}",
        severity=severity_str,
        trust_score=trust_score,
        action=action_str,
    )

    return {"message": action_str, "device": updated}


@router.post("/{device_id}/simulate-tamper")
def simulate_tamper_event(device_id: str):
    dev = db_get_device(device_id)
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")

    now = datetime.datetime.now()
    now_time = now.strftime("%I:%M:%S %p")
    now_date = now.strftime("%d %B %Y")
    now_str = now.strftime("%d %b %Y | %I:%M:%S %p")

    identity_score = 45.0
    sensor_score = 15.0
    network_score = 25.0
    integrity_score = 10.0
    composite = trust_engine.calculate_composite_score(
        identity_score, sensor_score, network_score, integrity_score
    )
    status, action_msg, comm_allowed = trust_engine.evaluate_status(composite)

    updated = update_device(
        device_id,
        {
            "trust_score": composite,
            "identity_score": identity_score,
            "sensor_score": sensor_score,
            "network_score": network_score,
            "integrity_score": integrity_score,
            "status": status,
            "communication_allowed": comm_allowed,
            "enclosure_sealed": False,
            "last_updated": now_str,
        },
    )

    append_telemetry(
        {
            "device_id": device_id,
            "timestamp": now_str,
            "weight_kg": 8.45,
            "raw_adc": 420500,
            "calibration_factor": float(dev.get("baseline_cal_factor", 420.5)) * 1.18,
            "enclosure_open": True,
            "rtc_drift_ms": 1920.0,
            "packet_latency_ms": 680.0,
            "checksum_valid": False,
            "anomaly_flags": [
                "Physical Enclosure Breach",
                "Calibration Manipulation (+18.0%)",
                "CRC Checksum Failure",
                "RTC Clock Manipulation (1920 ms)",
            ],
            "sensor_score": sensor_score,
            "trust_score": composite,
        }
    )

    new_alert = create_alert(
        device_id=device_id,
        event="Simulated Hardware Enclosure & Telemetry Tampering Detected",
        severity="critical",
        trust_score=composite,
        status=status.upper(),
        action_taken=action_msg,
        time_str=now_time,
        date_str=now_date,
    )

    append_trust_history(device_id, now.strftime("%I:%M %p"), composite, "Tamper Breach Detected")
    append_event(
        device_id=device_id,
        event="Simulated Hardware Tampering Detected",
        severity="critical",
        trust_score=composite,
        action="Device Blocked" if not comm_allowed else "Warning",
    )

    return {"message": "Tamper simulation triggered successfully", "device": updated, "alert": new_alert}
