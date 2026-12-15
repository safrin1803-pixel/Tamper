from pydantic import BaseModel, Field
from typing import List, Optional


class DeviceBase(BaseModel):
    device_id: str = Field(..., description="Unique Device Identifier (e.g., DEV-001)")
    instrument_type: str = Field(..., description="Type of instrument e.g. Digital Weighing Instrument")
    sensor_id: str = Field(..., description="Connected Sensor ID e.g. HX711-001")
    mac_address: str = Field(..., description="Device MAC address")
    ip_address: str = Field(..., description="Device IP address")
    location: str = Field(..., description="Physical unit location e.g. Inspection Unit - Chennai")


class DeviceCreate(DeviceBase):
    baseline_cal_factor: float = 420.5


class Device(DeviceBase):
    registration_date: str
    last_updated: str
    trust_score: float = 100.0
    identity_score: float = 100.0
    sensor_score: float = 100.0
    network_score: float = 100.0
    integrity_score: float = 100.0
    status: str = "Trusted"  # Trusted, Suspicious, Blocked
    communication_allowed: bool = True
    identity_verified: bool = True
    baseline_cal_factor: float = 420.5
    enclosure_sealed: bool = True


class IdentityChallengeResponse(BaseModel):
    device_id: str
    nonce: str
    expires_in_seconds: int
    algorithm: str = "HMAC-SHA256"
    signing_format: str = "{device_id}:{nonce}:{mac_address}:{sensor_id}"


class IdentityVerifyRequest(BaseModel):
    nonce: str
    mac_address: str
    sensor_id: str
    signature: str


class SensorTelemetryRequest(BaseModel):
    weight_kg: float = Field(..., ge=-10.0, le=5000.0)
    raw_adc: int
    calibration_factor: float = Field(..., gt=0)
    enclosure_open: bool = False
    rtc_drift_ms: float = 0.0
    packet_latency_ms: float = 15.0
    checksum_valid: bool = True


class SensorTelemetryRecord(BaseModel):
    id: int
    device_id: str
    timestamp: str
    weight_kg: float
    raw_adc: int
    calibration_factor: float
    enclosure_open: bool
    rtc_drift_ms: float
    packet_latency_ms: float
    checksum_valid: bool
    anomaly_flags: List[str]
    sensor_score: float
    trust_score: float
