from typing import Any, Dict, List, Tuple
from backend.database import get_settings_db


class TrustEngine:
    def __init__(self, trusted_threshold: float = 80.0, suspicious_threshold: float = 50.0):
        self.trusted_threshold = trusted_threshold
        self.suspicious_threshold = suspicious_threshold
        self.auto_block_enabled = True
        self.sync_from_db()

    def sync_from_db(self):
        try:
            settings = get_settings_db()
            if "trusted_threshold" in settings:
                self.trusted_threshold = float(settings["trusted_threshold"])
            if "suspicious_threshold" in settings:
                self.suspicious_threshold = float(settings["suspicious_threshold"])
            if "auto_block_enabled" in settings:
                self.auto_block_enabled = bool(settings["auto_block_enabled"])
        except Exception:
            pass

    def calculate_composite_score(
        self, identity: float, sensor: float, network: float, integrity: float
    ) -> float:
        # Weighted evaluation for metrology security:
        # Identity: 30%, Sensor: 30%, Network: 20%, Integrity: 20%
        score = (identity * 0.30) + (sensor * 0.30) + (network * 0.20) + (integrity * 0.20)
        return round(max(0.0, min(100.0, score)), 1)

    def evaluate_status(self, score: float) -> Tuple[str, str, bool]:
        if score >= self.trusted_threshold:
            return "Trusted", "Communication Allowed", True
        elif score >= self.suspicious_threshold:
            return "Suspicious", "Monitoring + Warning Active", True
        else:
            if self.auto_block_enabled:
                return "Blocked", "Communication Restricted + Alert", False
            return "Suspicious", "Critical Warning (Auto-Block Disabled)", True

    def evaluate_telemetry(
        self,
        device: Dict[str, Any],
        weight_kg: float,
        raw_adc: int,
        calibration_factor: float,
        enclosure_open: bool,
        rtc_drift_ms: float,
        packet_latency_ms: float,
        checksum_valid: bool,
    ) -> Dict[str, Any]:
        """Evaluate live sensor telemetry against device baseline and detect tampering."""
        anomalies: List[str] = []
        sensor_score = 100.0
        network_score = 100.0
        integrity_score = 100.0

        baseline_cal = float(device.get("baseline_cal_factor", 420.5))
        cal_diff_pct = abs(calibration_factor - baseline_cal) / max(baseline_cal, 1e-6) * 100.0

        # 1. Check calibration factor manipulation
        if cal_diff_pct > 5.0:
            anomalies.append(f"Calibration Manipulation ({cal_diff_pct:.1f}% drift)")
            sensor_score -= 55.0
            integrity_score -= 35.0
        elif cal_diff_pct > 1.0:
            anomalies.append(f"Calibration Drift ({cal_diff_pct:.1f}%)")
            sensor_score -= 22.0
            integrity_score -= 10.0

        # 2. Check ADC-to-weight physics consistency (weight_kg * cal_factor * 100 ~= raw_adc)
        if weight_kg >= 0.05 and raw_adc > 0:
            expected_weight = raw_adc / (calibration_factor * 100.0)
            rel_err = abs(expected_weight - weight_kg) / max(weight_kg, 0.1) * 100.0
            if rel_err > 10.0:
                anomalies.append(f"ADC/Weight Mismatch ({rel_err:.1f}%)")
                sensor_score -= 35.0
        elif weight_kg < 0:
            anomalies.append("Negative Weight Reading")
            sensor_score -= 30.0

        # 3. Physical enclosure tamper switch
        if enclosure_open:
            anomalies.append("Physical Enclosure Breach")
            integrity_score -= 65.0
            sensor_score -= 25.0

        # 4. Payload checksum / CRC verification
        if not checksum_valid:
            anomalies.append("CRC Checksum Failure")
            integrity_score -= 50.0

        # 5. RTC clock manipulation check
        abs_drift = abs(rtc_drift_ms)
        if abs_drift > 1000.0:
            anomalies.append(f"RTC Clock Manipulation ({rtc_drift_ms:.0f} ms)")
            network_score -= 45.0
            integrity_score -= 25.0
        elif abs_drift > 300.0:
            anomalies.append(f"RTC Clock Drift ({rtc_drift_ms:.0f} ms)")
            network_score -= 18.0

        # 6. Network latency / packet replay jitter check
        if packet_latency_ms > 500.0:
            anomalies.append(f"Severe Network Delay ({packet_latency_ms:.0f} ms)")
            network_score -= 40.0
        elif packet_latency_ms > 150.0:
            anomalies.append(f"Network Jitter ({packet_latency_ms:.0f} ms)")
            network_score -= 15.0

        sensor_score = round(max(0.0, min(100.0, sensor_score)), 1)
        network_score = round(max(0.0, min(100.0, network_score)), 1)
        integrity_score = round(max(0.0, min(100.0, integrity_score)), 1)
        identity_score = float(device["identity_score"])

        composite = self.calculate_composite_score(
            identity_score, sensor_score, network_score, integrity_score
        )
        status, action_msg, comm_allowed = self.evaluate_status(composite)

        return {
            "anomaly_flags": anomalies,
            "identity_score": identity_score,
            "sensor_score": sensor_score,
            "network_score": network_score,
            "integrity_score": integrity_score,
            "trust_score": composite,
            "status": status,
            "action_message": action_msg,
            "communication_allowed": comm_allowed,
        }

    def generate_explanation(self, score: float, status: str) -> str:
        if status == "Trusted":
            return "Device identity verified via HMAC-SHA256 challenge-response and HX711 telemetry consistency. Communication protocol active."
        elif status == "Suspicious":
            return "Anomalous calibration drift, RTC skew, or network timing detected on instrument bus. Elevated security logging active."
        else:
            return "CRITICAL ALERT: Physical enclosure breach, identity spoof, or sensor calibration manipulation detected. Instrument communication automatically restricted."


trust_engine = TrustEngine()
