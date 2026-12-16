import datetime
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
from contextlib import contextmanager
from typing import Any, Dict, List, Optional

DB_PATH = (
    "/tmp/trustweigh.db"
    if os.environ.get("VERCEL")
    else os.path.join(os.path.dirname(__file__), "trustweigh.db")
)
GENESIS_HASH = "0" * 64


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def compute_event_hash(
    event_id: str,
    date_str: str,
    time_str: str,
    device_id: str,
    event: str,
    severity: str,
    trust_score: float,
    action: str,
    prev_hash: str,
) -> str:
    payload = f"{event_id}|{date_str}|{time_str}|{device_id}|{event}|{severity}|{float(trust_score):.1f}|{action}|{prev_hash}"
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def init_db():
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS devices (
                device_id TEXT PRIMARY KEY,
                instrument_type TEXT NOT NULL,
                sensor_id TEXT NOT NULL,
                mac_address TEXT NOT NULL,
                ip_address TEXT NOT NULL,
                location TEXT NOT NULL,
                registration_date TEXT NOT NULL,
                last_updated TEXT NOT NULL,
                trust_score REAL NOT NULL,
                identity_score REAL NOT NULL,
                sensor_score REAL NOT NULL,
                network_score REAL NOT NULL,
                integrity_score REAL NOT NULL,
                status TEXT NOT NULL,
                communication_allowed INTEGER NOT NULL,
                device_secret TEXT NOT NULL,
                identity_verified INTEGER NOT NULL DEFAULT 1,
                baseline_cal_factor REAL NOT NULL DEFAULT 420.5,
                enclosure_sealed INTEGER NOT NULL DEFAULT 1
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS trust_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                device_id TEXT NOT NULL,
                time TEXT NOT NULL,
                score REAL NOT NULL,
                event TEXT NOT NULL
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS sensor_telemetry (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                device_id TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                weight_kg REAL NOT NULL,
                raw_adc INTEGER NOT NULL,
                calibration_factor REAL NOT NULL,
                enclosure_open INTEGER NOT NULL,
                rtc_drift_ms REAL NOT NULL,
                packet_latency_ms REAL NOT NULL,
                checksum_valid INTEGER NOT NULL,
                anomaly_flags TEXT NOT NULL,
                sensor_score REAL NOT NULL,
                trust_score REAL NOT NULL
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS alerts (
                id TEXT PRIMARY KEY,
                device_id TEXT NOT NULL,
                event TEXT NOT NULL,
                severity TEXT NOT NULL,
                trust_score REAL NOT NULL,
                status TEXT NOT NULL,
                action_taken TEXT NOT NULL,
                time TEXT NOT NULL,
                date TEXT NOT NULL,
                acknowledged INTEGER NOT NULL DEFAULT 0,
                seq INTEGER NOT NULL
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS events (
                seq INTEGER PRIMARY KEY AUTOINCREMENT,
                id TEXT UNIQUE NOT NULL,
                date TEXT NOT NULL,
                time TEXT NOT NULL,
                device_id TEXT NOT NULL,
                event TEXT NOT NULL,
                severity TEXT NOT NULL,
                trust_score REAL NOT NULL,
                action TEXT NOT NULL,
                prev_hash TEXT NOT NULL,
                event_hash TEXT NOT NULL
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS auth_challenges (
                nonce TEXT PRIMARY KEY,
                device_id TEXT NOT NULL,
                expires_at REAL NOT NULL,
                used INTEGER NOT NULL DEFAULT 0
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
            """
        )

        # Seed only if devices table is empty
        count = cur.execute("SELECT COUNT(*) FROM devices").fetchone()[0]
        if count == 0:
            _seed_initial_data(conn)


def _seed_initial_data(conn: sqlite3.Connection):
    cur = conn.cursor()
    seed_devices = [
        {
            "device_id": "DEV-001",
            "instrument_type": "Digital Weighing Instrument",
            "sensor_id": "HX711-001",
            "mac_address": "AA:BB:CC:DD:EE:01",
            "ip_address": "192.168.1.101",
            "location": "Inspection Unit - Chennai",
            "registration_date": "21 Aug 2026",
            "last_updated": "21 Aug 2026 | 03:12:25 PM",
            "trust_score": 96.6,
            "identity_score": 100.0,
            "sensor_score": 98.0,
            "network_score": 94.0,
            "integrity_score": 92.0,
            "status": "Trusted",
            "communication_allowed": 1,
            "device_secret": "tw-secret-dev001-9f3a7c12e8b44d11",
            "identity_verified": 1,
            "baseline_cal_factor": 420.5,
            "enclosure_sealed": 1,
        },
        {
            "device_id": "DEV-002",
            "instrument_type": "Digital Weighing Instrument",
            "sensor_id": "HX711-002",
            "mac_address": "AA:BB:CC:DD:EE:02",
            "ip_address": "192.168.1.102",
            "location": "Verification Bay 2 - Mumbai",
            "registration_date": "20 Aug 2026",
            "last_updated": "21 Aug 2026 | 03:12:18 PM",
            "trust_score": 92.6,
            "identity_score": 100.0,
            "sensor_score": 90.0,
            "network_score": 92.0,
            "integrity_score": 86.0,
            "status": "Trusted",
            "communication_allowed": 1,
            "device_secret": "tw-secret-dev002-7c21b904a5d66e33",
            "identity_verified": 1,
            "baseline_cal_factor": 420.5,
            "enclosure_sealed": 1,
        },
        {
            "device_id": "DEV-003",
            "instrument_type": "Measuring Instrument",
            "sensor_id": "HX711-003",
            "mac_address": "AA:BB:CC:DD:EE:03",
            "ip_address": "192.168.1.103",
            "location": "Regional Hub - Delhi",
            "registration_date": "18 Aug 2026",
            "last_updated": "21 Aug 2026 | 03:11:54 PM",
            "trust_score": 69.1,
            "identity_score": 85.0,
            "sensor_score": 60.0,
            "network_score": 70.0,
            "integrity_score": 58.0,
            "status": "Suspicious",
            "communication_allowed": 1,
            "device_secret": "tw-secret-dev003-3e84f019c2a77b55",
            "identity_verified": 1,
            "baseline_cal_factor": 420.5,
            "enclosure_sealed": 1,
        },
        {
            "device_id": "DEV-004",
            "instrument_type": "Digital Weighing Instrument",
            "sensor_id": "HX711-004",
            "mac_address": "AA:BB:CC:DD:EE:04",
            "ip_address": "192.168.1.104",
            "location": "Metrology Lab - Bengaluru",
            "registration_date": "15 Aug 2026",
            "last_updated": "21 Aug 2026 | 03:10:42 PM",
            "trust_score": 22.5,
            "identity_score": 40.0,
            "sensor_score": 15.0,
            "network_score": 20.0,
            "integrity_score": 10.0,
            "status": "Blocked",
            "communication_allowed": 0,
            "device_secret": "tw-secret-dev004-6b12d448e9f00c77",
            "identity_verified": 0,
            "baseline_cal_factor": 420.5,
            "enclosure_sealed": 0,
        },
        {
            "device_id": "DEV-005",
            "instrument_type": "Electronic Scale",
            "sensor_id": "HX711-005",
            "mac_address": "AA:BB:CC:DD:EE:05",
            "ip_address": "192.168.1.105",
            "location": "Port Checkpoint - Kochi",
            "registration_date": "21 Aug 2026",
            "last_updated": "21 Aug 2026 | 03:08:10 PM",
            "trust_score": 90.3,
            "identity_score": 95.0,
            "sensor_score": 88.0,
            "network_score": 92.0,
            "integrity_score": 85.0,
            "status": "Trusted",
            "communication_allowed": 1,
            "device_secret": "tw-secret-dev005-1a55e893b0c22d99",
            "identity_verified": 1,
            "baseline_cal_factor": 420.5,
            "enclosure_sealed": 1,
        },
    ]
    for d in seed_devices:
        cur.execute(
            """
            INSERT INTO devices (
                device_id, instrument_type, sensor_id, mac_address, ip_address,
                location, registration_date, last_updated, trust_score,
                identity_score, sensor_score, network_score, integrity_score,
                status, communication_allowed, device_secret, identity_verified,
                baseline_cal_factor, enclosure_sealed
            ) VALUES (
                :device_id, :instrument_type, :sensor_id, :mac_address, :ip_address,
                :location, :registration_date, :last_updated, :trust_score,
                :identity_score, :sensor_score, :network_score, :integrity_score,
                :status, :communication_allowed, :device_secret, :identity_verified,
                :baseline_cal_factor, :enclosure_sealed
            )
            """,
            d,
        )

    histories = {
        "DEV-001": [
            ("09:00 AM", 96.0, "Authentication Success"),
            ("10:00 AM", 96.0, "Telemetry Normal"),
            ("11:00 AM", 95.5, "Telemetry Normal"),
            ("12:00 PM", 96.0, "Telemetry Normal"),
            ("01:00 PM", 96.5, "Telemetry Normal"),
            ("02:00 PM", 97.0, "Telemetry Normal"),
            ("03:00 PM", 96.6, "Telemetry Normal"),
        ],
        "DEV-002": [
            ("09:00 AM", 93.0, "Authentication Success"),
            ("12:00 PM", 92.8, "Telemetry Normal"),
            ("03:00 PM", 92.6, "Telemetry Normal"),
        ],
        "DEV-003": [
            ("09:00 AM", 95.0, "Authentication Success"),
            ("10:00 AM", 92.0, "Minor Latency"),
            ("11:00 AM", 88.0, "Clock Drift Warning"),
            ("12:00 PM", 80.0, "Sensor Jitter"),
            ("01:00 PM", 74.0, "Suspicious Packet Loss"),
            ("02:00 PM", 69.1, "Unverified Cal Threshold"),
            ("03:00 PM", 69.1, "Suspicious Behaviour Flagged"),
        ],
        "DEV-004": [
            ("09:00 AM", 96.0, "Authentication Success"),
            ("10:00 AM", 95.0, "Telemetry Normal"),
            ("11:00 AM", 93.0, "Telemetry Normal"),
            ("12:00 PM", 88.0, "Enclosure Tamper Switch Trip"),
            ("01:00 PM", 72.0, "CRC Checksum Failure"),
            ("02:00 PM", 54.0, "Sensor Bypass Detected"),
            ("02:30 PM", 22.5, "Unauthorized Tampering Detected"),
            ("03:10 PM", 22.5, "Device Communication Restricted"),
        ],
        "DEV-005": [
            ("09:00 AM", 91.0, "Authentication Success"),
            ("03:00 PM", 90.3, "Telemetry Normal"),
        ],
    }
    for dev_id, pts in histories.items():
        for t, score, evt in pts:
            cur.execute(
                "INSERT INTO trust_history (device_id, time, score, event) VALUES (?, ?, ?, ?)",
                (dev_id, t, score, evt),
            )

    seed_telemetry = [
        ("DEV-001", "21 Aug 2026 | 03:12:25 PM", 10.002, 420584, 420.5, 0, 12.0, 14.0, 1, "[]", 98.0, 96.6),
        ("DEV-002", "21 Aug 2026 | 03:12:18 PM", 5.001, 210292, 420.5, 0, 18.0, 22.0, 1, "[]", 90.0, 92.6),
        ("DEV-003", "21 Aug 2026 | 03:11:54 PM", 9.840, 420500, 427.3, 0, 620.0, 310.0, 1, '["Calibration Drift (+1.6%)", "RTC Clock Drift (620 ms)"]', 60.0, 69.1),
        ("DEV-004", "21 Aug 2026 | 03:10:42 PM", 8.500, 420500, 494.7, 1, 1850.0, 740.0, 0, '["Enclosure Breach", "Calibration Manipulation", "Checksum Failure", "RTC Clock Manipulation"]', 15.0, 22.5),
        ("DEV-005", "21 Aug 2026 | 03:08:10 PM", 25.004, 1051418, 420.5, 0, 15.0, 19.0, 1, "[]", 88.0, 90.3),
    ]
    for row in seed_telemetry:
        cur.execute(
            """
            INSERT INTO sensor_telemetry (
                device_id, timestamp, weight_kg, raw_adc, calibration_factor,
                enclosure_open, rtc_drift_ms, packet_latency_ms, checksum_valid,
                anomaly_flags, sensor_score, trust_score
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            row,
        )

    seed_alerts = [
        ("ALT-1001", "DEV-004", "Unauthorized Tampering Detected", "critical", 22.5, "BLOCKED", "Communication Restricted", "03:10:42 PM", "21 August 2026", 0, 3),
        ("ALT-1002", "DEV-003", "Suspicious behaviour detected", "warning", 69.1, "SUSPICIOUS", "Monitoring + Warning Active", "03:11:54 PM", "21 August 2026", 0, 2),
        ("ALT-1003", "DEV-001", "Device authentication successful", "normal", 96.6, "TRUSTED", "Allowed", "03:12:25 PM", "21 August 2026", 1, 1),
    ]
    for a in seed_alerts:
        cur.execute(
            """
            INSERT INTO alerts (id, device_id, event, severity, trust_score, status, action_taken, time, date, acknowledged, seq)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            a,
        )

    # Seed events oldest -> newest so hash chain links chronologically
    seed_events = [
        ("EVT-805", "21 Aug 2026", "02:30:15 PM", "DEV-004", "Integrity Check Mismatch", "critical", 45.0, "Risk Elevated"),
        ("EVT-804", "21 Aug 2026", "02:45:10 PM", "DEV-002", "Heartbeat Verified", "normal", 92.6, "Allowed"),
        ("EVT-803", "21 Aug 2026", "03:10:42 PM", "DEV-004", "Tampering Detected", "critical", 22.5, "Device Blocked"),
        ("EVT-802", "21 Aug 2026", "03:11:54 PM", "DEV-003", "Suspicious Behaviour", "warning", 69.1, "Warning"),
        ("EVT-801", "21 Aug 2026", "03:12:25 PM", "DEV-001", "Authentication Success", "normal", 96.6, "Allowed"),
    ]
    prev_hash = GENESIS_HASH
    for evt_id, date_s, time_s, dev_id, evt_txt, sev, score, action in seed_events:
        eh = compute_event_hash(evt_id, date_s, time_s, dev_id, evt_txt, sev, score, action, prev_hash)
        cur.execute(
            """
            INSERT INTO events (id, date, time, device_id, event, severity, trust_score, action, prev_hash, event_hash)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (evt_id, date_s, time_s, dev_id, evt_txt, sev, score, action, prev_hash, eh),
        )
        prev_hash = eh

    default_settings = {
        "trusted_threshold": 80.0,
        "suspicious_threshold": 50.0,
        "untrusted_threshold": 49.9,
        "auto_block_enabled": True,
        "alert_notifications": True,
        "telemetry_interval_sec": 5,
    }
    for k, v in default_settings.items():
        cur.execute("INSERT INTO settings (key, value) VALUES (?, ?)", (k, json.dumps(v)))


def _row_to_device(row: sqlite3.Row) -> Dict[str, Any]:
    d = dict(row)
    d["communication_allowed"] = bool(d["communication_allowed"])
    d["identity_verified"] = bool(d["identity_verified"])
    d["enclosure_sealed"] = bool(d["enclosure_sealed"])
    return d


def list_devices(status: Optional[str] = None, search: Optional[str] = None) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM devices ORDER BY device_id ASC").fetchall()
        result = [_row_to_device(r) for r in rows]
        if status and status.lower() != "all":
            result = [d for d in result if d["status"].lower() == status.lower()]
        if search:
            s = search.lower()
            result = [
                d for d in result
                if s in d["device_id"].lower()
                or s in d["instrument_type"].lower()
                or s in d["location"].lower()
                or s in d["mac_address"].lower()
            ]
        return result


def get_device(device_id: str) -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM devices WHERE device_id = ?", (device_id,)).fetchone()
        return _row_to_device(row) if row else None


def create_device(device_data: Dict[str, Any]) -> Dict[str, Any]:
    device_secret = device_data.get("device_secret") or f"tw-secret-{secrets.token_hex(16)}"
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO devices (
                device_id, instrument_type, sensor_id, mac_address, ip_address,
                location, registration_date, last_updated, trust_score,
                identity_score, sensor_score, network_score, integrity_score,
                status, communication_allowed, device_secret, identity_verified,
                baseline_cal_factor, enclosure_sealed
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                device_data["device_id"],
                device_data["instrument_type"],
                device_data["sensor_id"],
                device_data["mac_address"],
                device_data["ip_address"],
                device_data["location"],
                device_data["registration_date"],
                device_data["last_updated"],
                device_data["trust_score"],
                device_data["identity_score"],
                device_data["sensor_score"],
                device_data["network_score"],
                device_data["integrity_score"],
                device_data["status"],
                1 if device_data["communication_allowed"] else 0,
                device_secret,
                1 if device_data.get("identity_verified", True) else 0,
                device_data.get("baseline_cal_factor", 420.5),
                1 if device_data.get("enclosure_sealed", True) else 0,
            ),
        )
    return get_device(device_data["device_id"])


def update_device(device_id: str, fields: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    if not fields:
        return get_device(device_id)
    normalized = {}
    for k, v in fields.items():
        if k in ("communication_allowed", "identity_verified", "enclosure_sealed"):
            normalized[k] = 1 if v else 0
        else:
            normalized[k] = v
    assignments = ", ".join(f"{k} = ?" for k in normalized.keys())
    values = list(normalized.values()) + [device_id]
    with get_conn() as conn:
        conn.execute(f"UPDATE devices SET {assignments} WHERE device_id = ?", values)
    return get_device(device_id)


def get_device_history(device_id: str) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT time, score, event FROM trust_history WHERE device_id = ? ORDER BY id ASC",
            (device_id,),
        ).fetchall()
        return [dict(r) for r in rows]


def append_trust_history(device_id: str, time_str: str, score: float, event: str):
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO trust_history (device_id, time, score, event) VALUES (?, ?, ?, ?)",
            (device_id, time_str, score, event),
        )


def append_telemetry(record: Dict[str, Any]) -> Dict[str, Any]:
    with get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO sensor_telemetry (
                device_id, timestamp, weight_kg, raw_adc, calibration_factor,
                enclosure_open, rtc_drift_ms, packet_latency_ms, checksum_valid,
                anomaly_flags, sensor_score, trust_score
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                record["device_id"],
                record["timestamp"],
                record["weight_kg"],
                record["raw_adc"],
                record["calibration_factor"],
                1 if record["enclosure_open"] else 0,
                record["rtc_drift_ms"],
                record["packet_latency_ms"],
                1 if record["checksum_valid"] else 0,
                json.dumps(record["anomaly_flags"]),
                record["sensor_score"],
                record["trust_score"],
            ),
        )
        record["id"] = cur.lastrowid
        return record


def get_device_telemetry(device_id: str, limit: int = 20) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM sensor_telemetry WHERE device_id = ? ORDER BY id DESC LIMIT ?",
            (device_id, limit),
        ).fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d["enclosure_open"] = bool(d["enclosure_open"])
            d["checksum_valid"] = bool(d["checksum_valid"])
            d["anomaly_flags"] = json.loads(d["anomaly_flags"])
            out.append(d)
        return out


def list_alerts(severity: Optional[str] = None, device_id: Optional[str] = None) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM alerts ORDER BY seq DESC").fetchall()
        result = []
        for r in rows:
            d = dict(r)
            d["acknowledged"] = bool(d["acknowledged"])
            result.append(d)
        if severity and severity.lower() != "all":
            result = [a for a in result if a["severity"].lower() == severity.lower()]
        if device_id:
            result = [a for a in result if a["device_id"].lower() == device_id.lower()]
        return result


def create_alert(
    device_id: str,
    event: str,
    severity: str,
    trust_score: float,
    status: str,
    action_taken: str,
    time_str: Optional[str] = None,
    date_str: Optional[str] = None,
) -> Dict[str, Any]:
    now = datetime.datetime.now()
    t_str = time_str or now.strftime("%I:%M:%S %p")
    d_str = date_str or now.strftime("%d %B %Y")
    with get_conn() as conn:
        max_seq = conn.execute("SELECT COALESCE(MAX(seq), 0) FROM alerts").fetchone()[0]
        seq = max_seq + 1
        alert_id = f"ALT-{1000 + seq}"
        conn.execute(
            """
            INSERT INTO alerts (id, device_id, event, severity, trust_score, status, action_taken, time, date, acknowledged, seq)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
            """,
            (alert_id, device_id, event, severity, trust_score, status, action_taken, t_str, d_str, seq),
        )
        return {
            "id": alert_id,
            "device_id": device_id,
            "event": event,
            "severity": severity,
            "trust_score": trust_score,
            "status": status,
            "action_taken": action_taken,
            "time": t_str,
            "date": d_str,
            "acknowledged": False,
        }


def acknowledge_alert_db(alert_id: str) -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        conn.execute("UPDATE alerts SET acknowledged = 1 WHERE id = ?", (alert_id,))
        row = conn.execute("SELECT * FROM alerts WHERE id = ?", (alert_id,)).fetchone()
        if not row:
            return None
        d = dict(row)
        d["acknowledged"] = bool(d["acknowledged"])
        return d


def append_event(
    device_id: str,
    event: str,
    severity: str,
    trust_score: float,
    action: str,
    date_str: Optional[str] = None,
    time_str: Optional[str] = None,
) -> Dict[str, Any]:
    now = datetime.datetime.now()
    d_str = date_str or now.strftime("%d %b %Y")
    t_str = time_str or now.strftime("%I:%M:%S %p")
    with get_conn() as conn:
        last_row = conn.execute("SELECT seq, event_hash FROM events ORDER BY seq DESC LIMIT 1").fetchone()
        prev_hash = last_row["event_hash"] if last_row else GENESIS_HASH
        next_seq = (last_row["seq"] + 1) if last_row else 1
        event_id = f"EVT-{800 + next_seq}"
        eh = compute_event_hash(event_id, d_str, t_str, device_id, event, severity, trust_score, action, prev_hash)
        conn.execute(
            """
            INSERT INTO events (id, date, time, device_id, event, severity, trust_score, action, prev_hash, event_hash)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (event_id, d_str, t_str, device_id, event, severity, float(trust_score), action, prev_hash, eh),
        )
        return {
            "id": event_id,
            "date": d_str,
            "time": t_str,
            "device_id": device_id,
            "event": event,
            "severity": severity,
            "trust_score": float(trust_score),
            "action": action,
            "prev_hash": prev_hash,
            "event_hash": eh,
        }


def list_events(
    search: Optional[str] = None,
    device_id: Optional[str] = None,
    severity: Optional[str] = None,
) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM events ORDER BY seq DESC").fetchall()
        result = [dict(r) for r in rows]
        if severity and severity.lower() != "all":
            result = [e for e in result if e["severity"].lower() == severity.lower()]
        if device_id:
            result = [e for e in result if e["device_id"].lower() == device_id.lower()]
        if search:
            s = search.lower()
            result = [
                e for e in result
                if s in e["event"].lower()
                or s in e["device_id"].lower()
                or s in e["action"].lower()
            ]
        return result


def verify_event_chain() -> Dict[str, Any]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM events ORDER BY seq ASC").fetchall()
        expected_prev = GENESIS_HASH
        verified_count = 0
        for r in rows:
            if r["prev_hash"] != expected_prev:
                return {
                    "valid": False,
                    "total_events": len(rows),
                    "verified_count": verified_count,
                    "broken_event_id": r["id"],
                    "reason": "Previous hash link mismatch",
                }
            recomputed = compute_event_hash(
                r["id"],
                r["date"],
                r["time"],
                r["device_id"],
                r["event"],
                r["severity"],
                r["trust_score"],
                r["action"],
                r["prev_hash"],
            )
            if not hmac.compare_digest(recomputed, r["event_hash"]):
                return {
                    "valid": False,
                    "total_events": len(rows),
                    "verified_count": verified_count,
                    "broken_event_id": r["id"],
                    "reason": "Event payload SHA-256 hash mismatch",
                }
            expected_prev = r["event_hash"]
            verified_count += 1
        return {
            "valid": True,
            "total_events": len(rows),
            "verified_count": verified_count,
            "latest_hash": expected_prev,
            "broken_event_id": None,
            "reason": "All audit events verified via SHA-256 hash chain",
        }


def create_auth_challenge(device_id: str, ttl_seconds: int = 300) -> str:
    nonce = secrets.token_hex(16)
    expires_at = datetime.datetime.now().timestamp() + ttl_seconds
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO auth_challenges (nonce, device_id, expires_at, used) VALUES (?, ?, ?, 0)",
            (nonce, device_id, expires_at),
        )
    return nonce


def consume_auth_challenge(device_id: str, nonce: str) -> tuple[bool, str]:
    now_ts = datetime.datetime.now().timestamp()
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM auth_challenges WHERE nonce = ? AND device_id = ?",
            (nonce, device_id),
        ).fetchone()
        if not row:
            return False, "Unknown challenge nonce"
        if row["used"]:
            return False, "Challenge nonce already used (possible replay attack)"
        if now_ts > row["expires_at"]:
            return False, "Challenge nonce expired"
        conn.execute("UPDATE auth_challenges SET used = 1 WHERE nonce = ?", (nonce,))
        return True, "Valid"


def compute_device_hmac(device_secret: str, device_id: str, nonce: str, mac_address: str, sensor_id: str) -> str:
    msg = f"{device_id}:{nonce}:{mac_address}:{sensor_id}".encode("utf-8")
    return hmac.new(device_secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def get_settings_db() -> Dict[str, Any]:
    with get_conn() as conn:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
        return {r["key"]: json.loads(r["value"]) for r in rows}


def update_settings_db(updates: Dict[str, Any]) -> Dict[str, Any]:
    with get_conn() as conn:
        for k, v in updates.items():
            conn.execute(
                "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                (k, json.dumps(v)),
            )
    return get_settings_db()


# Initialize DB on import
init_db()
