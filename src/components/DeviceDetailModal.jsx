import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  Ban,
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Activity,
  Send
} from 'lucide-react';
import {
  fetchDeviceTelemetry,
  hardwareSignChallenge,
  ingestDeviceTelemetry,
  requestIdentityChallenge,
  verifyDeviceIdentity
} from '../api';

export default function DeviceDetailModal({
  device,
  onClose,
  onToggleBlock,
  onSimulateTamper,
  onRefresh
}) {
  const [activeSection, setActiveSection] = useState('overview');

  // Identity Challenge-Response State
  const [nonce, setNonce] = useState('');
  const [macInput, setMacInput] = useState('');
  const [sensorInput, setSensorInput] = useState('');
  const [sigInput, setSigInput] = useState('');
  const [identityResult, setIdentityResult] = useState(null);
  const [identityLoading, setIdentityLoading] = useState(false);

  // Telemetry State
  const [telemetryRows, setTelemetryRows] = useState([]);
  const [weightKg, setWeightKg] = useState(10.0);
  const [rawAdc, setRawAdc] = useState(420500);
  const [calFactor, setCalFactor] = useState(420.5);
  const [enclosureOpen, setEnclosureOpen] = useState(false);
  const [rtcDriftMs, setRtcDriftMs] = useState(12);
  const [packetLatencyMs, setPacketLatencyMs] = useState(15);
  const [checksumValid, setChecksumValid] = useState(true);
  const [telemetryFeedback, setTelemetryFeedback] = useState(null);
  const [telemetryLoading, setTelemetryLoading] = useState(false);

  useEffect(() => {
    if (!device) return;
    setMacInput(device.mac_address);
    setSensorInput(device.sensor_id);
    setCalFactor(device.baseline_cal_factor ?? 420.5);
    setNonce('');
    setSigInput('');
    setIdentityResult(null);
    setTelemetryFeedback(null);

    let active = true;
    fetchDeviceTelemetry(device.device_id).then((rows) => {
      if (active) setTelemetryRows(rows || []);
    });
    return () => { active = false; };
  }, [device?.device_id, device?.last_updated]);

  if (!device) return null;

  const isBlocked = device.status === 'Blocked';

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Trusted':
        return <span className="badge-trusted px-3 py-1 rounded-full text-xs font-bold">🟢 TRUSTED</span>;
      case 'Suspicious':
        return <span className="badge-suspicious px-3 py-1 rounded-full text-xs font-bold">🟡 SUSPICIOUS</span>;
      case 'Blocked':
        return <span className="badge-blocked px-3 py-1 rounded-full text-xs font-bold">🔴 BLOCKED</span>;
      default:
        return null;
    }
  };

  const handleRequestChallenge = async () => {
    setIdentityLoading(true);
    setIdentityResult(null);
    try {
      const ch = await requestIdentityChallenge(device.device_id);
      setNonce(ch.nonce);
      setMacInput(device.mac_address);
      setSensorInput(device.sensor_id);
      setSigInput('');
    } catch (err) {
      setIdentityResult({ verified: false, reason: err.message });
    } finally {
      setIdentityLoading(false);
    }
  };

  const handleHardwareSign = async () => {
    if (!nonce) return;
    setIdentityLoading(true);
    try {
      const signed = await hardwareSignChallenge(device.device_id, nonce);
      setMacInput(signed.mac_address);
      setSensorInput(signed.sensor_id);
      setSigInput(signed.signature);
    } catch (err) {
      setIdentityResult({ verified: false, reason: err.message });
    } finally {
      setIdentityLoading(false);
    }
  };

  const handleSpoofSignature = () => {
    setMacInput('FF:EE:DD:CC:BB:99');
    setSigInput('0000deadbeef1234567890abcdef0000');
  };

  const handleVerifyIdentity = async () => {
    if (!nonce) {
      setIdentityResult({ verified: false, reason: 'Request a challenge nonce first.' });
      return;
    }
    setIdentityLoading(true);
    try {
      const res = await verifyDeviceIdentity(device.device_id, {
        nonce,
        mac_address: macInput,
        sensor_id: sensorInput,
        signature: sigInput
      });
      setIdentityResult(res);
      setNonce('');
      if (onRefresh) await onRefresh();
    } catch (err) {
      setIdentityResult({ verified: false, reason: err.message });
    } finally {
      setIdentityLoading(false);
    }
  };

  const applyTelemetryPreset = (preset) => {
    const baseCal = device.baseline_cal_factor ?? 420.5;
    if (preset === 'normal') {
      setWeightKg(10.0);
      setRawAdc(Math.round(10.0 * baseCal * 100));
      setCalFactor(baseCal);
      setEnclosureOpen(false);
      setRtcDriftMs(10);
      setPacketLatencyMs(14);
      setChecksumValid(true);
    } else if (preset === 'cal_drift') {
      setWeightKg(10.0);
      setRawAdc(Math.round(10.0 * baseCal * 100));
      setCalFactor(Number((baseCal * 1.12).toFixed(1)));
      setEnclosureOpen(false);
      setRtcDriftMs(20);
      setPacketLatencyMs(25);
      setChecksumValid(true);
    } else if (preset === 'enclosure') {
      setWeightKg(8.5);
      setRawAdc(Math.round(10.0 * baseCal * 100));
      setCalFactor(Number((baseCal * 1.15).toFixed(1)));
      setEnclosureOpen(true);
      setRtcDriftMs(1500);
      setPacketLatencyMs(620);
      setChecksumValid(false);
    }
  };

  const handleSendTelemetry = async (e) => {
    e.preventDefault();
    setTelemetryLoading(true);
    setTelemetryFeedback(null);
    try {
      const res = await ingestDeviceTelemetry(device.device_id, {
        weight_kg: Number(weightKg),
        raw_adc: Number(rawAdc),
        calibration_factor: Number(calFactor),
        enclosure_open: Boolean(enclosureOpen),
        rtc_drift_ms: Number(rtcDriftMs),
        packet_latency_ms: Number(packetLatencyMs),
        checksum_valid: Boolean(checksumValid)
      });
      setTelemetryFeedback({ ok: true, evaluation: res.evaluation });
      const rows = await fetchDeviceTelemetry(device.device_id);
      setTelemetryRows(rows || []);
      if (onRefresh) await onRefresh();
    } catch (err) {
      setTelemetryFeedback({ ok: false, error: err.message });
    } finally {
      setTelemetryLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 font-mono font-bold text-sm">
              {device.device_id}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-base font-bold text-white">{device.instrument_type}</h3>
                {getStatusBadge(device.status)}
              </div>
              <p className="text-xs text-slate-400 font-mono">Location: {device.location}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Switcher Tabs */}
        <div className="flex items-center gap-2 px-6 pt-3 pb-2 border-b border-slate-800 bg-slate-950/40">
          {[
            { id: 'overview', label: 'Hardware & Trust Metrics', icon: ShieldCheck },
            { id: 'identity', label: 'Identity Verification (HMAC)', icon: KeyRound },
            { id: 'telemetry', label: 'Sensor Data Monitor', icon: Activity }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeSection === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[65vh] overflow-y-auto">
          {activeSection === 'overview' && (
            <>
              {/* Hardware & Network Specification Grid */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 font-mono">
                  Device Information &amp; Telemetry Identifiers
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">Device ID</div>
                    <div className="text-sm font-bold font-mono text-cyan-400">{device.device_id}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">Instrument Type</div>
                    <div className="text-sm font-medium text-white">{device.instrument_type}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">Sensor ID</div>
                    <div className="text-sm font-mono text-blue-300">{device.sensor_id}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">MAC Address</div>
                    <div className="text-sm font-mono text-indigo-300">{device.mac_address}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">IP Address</div>
                    <div className="text-sm font-mono text-emerald-300">{device.ip_address}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">Hardware Security State</div>
                    <div className="text-xs font-mono text-slate-200">
                      Identity: <strong className={device.identity_verified ? 'text-emerald-400' : 'text-rose-400'}>
                        {device.identity_verified ? 'Verified' : 'Failed'}
                      </strong> | Seal:{' '}
                      <strong className={device.enclosure_sealed ? 'text-emerald-400' : 'text-rose-400'}>
                        {device.enclosure_sealed ? 'Sealed' : 'Breached'}
                      </strong>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">Registration Date</div>
                    <div className="text-xs font-mono text-slate-300">{device.registration_date}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="text-[10px] text-slate-500 font-semibold uppercase">Last Telemetry Timestamp</div>
                    <div className="text-xs font-mono text-amber-300">{device.last_updated}</div>
                  </div>
                </div>
              </div>

              {/* Trust Score & Metrics Breakdown */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
                    Trust Evaluation Metrics
                  </h4>
                  <span className="text-sm font-black font-mono text-white bg-blue-600/20 px-3 py-0.5 rounded-lg border border-blue-500/40">
                    Overall Score: {device.trust_score}%
                  </span>
                </div>

                <div className="space-y-3 p-4 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-slate-300">Device Identity Verification</span>
                      <span className="font-mono text-white">{device.identity_score}%</span>
                    </div>
                    <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                      <div className="bg-blue-500 h-full rounded-full" style={{ width: `${device.identity_score}%` }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-slate-300">Sensor Behaviour &amp; Noise Pattern</span>
                      <span className="font-mono text-white">{device.sensor_score}%</span>
                    </div>
                    <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                      <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${device.sensor_score}%` }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-slate-300">Network Telemetry Integrity</span>
                      <span className="font-mono text-white">{device.network_score}%</span>
                    </div>
                    <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                      <div className="bg-cyan-500 h-full rounded-full" style={{ width: `${device.network_score}%` }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-slate-300">Hardware &amp; Anti-Tamper Security</span>
                      <span className="font-mono text-white">{device.integrity_score}%</span>
                    </div>
                    <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                      <div className="bg-purple-500 h-full rounded-full" style={{ width: `${device.integrity_score}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeSection === 'identity' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-400 font-mono">
                  HMAC-SHA256 Challenge-Response Verification
                </h4>
                <p className="text-xs text-slate-400">
                  Issues a one-time cryptographic nonce, signs it with the device&apos;s provisioned secret key, and verifies MAC address, Sensor ID, and signature on the backend.
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleRequestChallenge}
                    disabled={identityLoading}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                  >
                    1. Issue Challenge Nonce
                  </button>
                  <button
                    type="button"
                    onClick={handleHardwareSign}
                    disabled={!nonce || identityLoading}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold disabled:opacity-40"
                  >
                    2a. Sign with Valid Device Key
                  </button>
                  <button
                    type="button"
                    onClick={handleSpoofSignature}
                    disabled={!nonce || identityLoading}
                    className="px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-xs font-bold disabled:opacity-40"
                  >
                    2b. Simulate Spoofed MAC / Signature
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Challenge Nonce</label>
                    <input
                      type="text"
                      value={nonce}
                      readOnly
                      placeholder="Click Issue Challenge Nonce"
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-cyan-300"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Reported MAC Address</label>
                    <input
                      type="text"
                      value={macInput}
                      onChange={(e) => setMacInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Reported Sensor ID</label>
                    <input
                      type="text"
                      value={sensorInput}
                      onChange={(e) => setSensorInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">HMAC-SHA256 Signature</label>
                    <input
                      type="text"
                      value={sigInput}
                      onChange={(e) => setSigInput(e.target.value)}
                      placeholder="Sign challenge or enter hex signature"
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-white"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleVerifyIdentity}
                  disabled={!nonce || identityLoading}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-40"
                >
                  3. Verify Device Identity
                </button>

                {identityResult && (
                  <div className={`p-3 rounded-xl border text-xs ${
                    identityResult.verified
                      ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                  }`}>
                    <div className="font-bold">
                      {identityResult.verified ? '✅ Identity Cryptographically Verified' : '❌ Identity Verification Failed'}
                    </div>
                    <div className="font-mono text-[11px] mt-1">{identityResult.reason}</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === 'telemetry' && (
            <div className="space-y-4">
              <form onSubmit={handleSendTelemetry} className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 font-mono">
                    Send Live HX711 Sensor Telemetry Frame
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyTelemetryPreset('normal')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold"
                    >
                      Normal Reading
                    </button>
                    <button
                      type="button"
                      onClick={() => applyTelemetryPreset('cal_drift')}
                      className="px-2.5 py-1 rounded-lg bg-amber-600/20 border border-amber-500/30 text-amber-300 text-[11px] font-semibold"
                    >
                      Calibration Drift
                    </button>
                    <button
                      type="button"
                      onClick={() => applyTelemetryPreset('enclosure')}
                      className="px-2.5 py-1 rounded-lg bg-rose-600/20 border border-rose-500/30 text-rose-300 text-[11px] font-semibold"
                    >
                      Enclosure + Tamper
                    </button>
                  </div>
                </div>

                {isBlocked && (
                  <div className="p-2.5 rounded-lg bg-rose-950/50 border border-rose-500/40 text-rose-300 text-[11px]">
                    This device is currently <strong>BLOCKED</strong>. Telemetry frames will be rejected (HTTP 403) until you restore communication below.
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Weight (kg)</label>
                    <input type="number" step="0.001" value={weightKg} onChange={(e) => setWeightKg(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-white" />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Raw ADC Count</label>
                    <input type="number" value={rawAdc} onChange={(e) => setRawAdc(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-white" />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Cal Factor (Base: {device.baseline_cal_factor ?? 420.5})</label>
                    <input type="number" step="0.1" value={calFactor} onChange={(e) => setCalFactor(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-white" />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">RTC Drift (ms)</label>
                    <input type="number" value={rtcDriftMs} onChange={(e) => setRtcDriftMs(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-white" />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Latency (ms)</label>
                    <input type="number" value={packetLatencyMs} onChange={(e) => setPacketLatencyMs(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-white" />
                  </div>
                  <div className="flex flex-col justify-center gap-1.5 pt-3">
                    <label className="flex items-center gap-2 text-xs text-slate-300">
                      <input type="checkbox" checked={enclosureOpen} onChange={(e) => setEnclosureOpen(e.target.checked)} />
                      <span>Enclosure Open</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-300">
                      <input type="checkbox" checked={checksumValid} onChange={(e) => setChecksumValid(e.target.checked)} />
                      <span>CRC Checksum Valid</span>
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={telemetryLoading}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{telemetryLoading ? 'Evaluating...' : 'Ingest & Evaluate Telemetry'}</span>
                </button>

                {telemetryFeedback && (
                  <div className={`p-3 rounded-xl border text-xs ${
                    telemetryFeedback.ok
                      ? 'bg-slate-900 border-slate-700 text-slate-200'
                      : 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                  }`}>
                    {telemetryFeedback.ok ? (
                      <div>
                        <div>
                          Status: <strong>{telemetryFeedback.evaluation.status}</strong> | Trust Score:{' '}
                          <strong>{telemetryFeedback.evaluation.trust_score}%</strong> | Sensor:{' '}
                          <strong>{telemetryFeedback.evaluation.sensor_score}%</strong>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          Anomalies: {telemetryFeedback.evaluation.anomaly_flags.length > 0
                            ? telemetryFeedback.evaluation.anomaly_flags.join(', ')
                            : 'None (Telemetry Normal)'}
                        </div>
                      </div>
                    ) : (
                      <div>{telemetryFeedback.error}</div>
                    )}
                  </div>
                )}
              </form>

              {/* Recent Telemetry Readings */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 font-mono">
                  Recent Sensor Readings ({telemetryRows.length})
                </h4>
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-[11px] font-mono">
                    <thead className="bg-slate-950 text-slate-400">
                      <tr>
                        <th className="p-2.5">Timestamp</th>
                        <th className="p-2.5">Weight</th>
                        <th className="p-2.5">Cal Factor</th>
                        <th className="p-2.5">Seal</th>
                        <th className="p-2.5">Anomalies</th>
                        <th className="p-2.5 text-right">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {telemetryRows.length === 0 ? (
                        <tr><td colSpan="6" className="p-4 text-center text-slate-500">No telemetry logged yet.</td></tr>
                      ) : telemetryRows.map((row) => (
                        <tr key={row.id} className="bg-slate-900/50">
                          <td className="p-2.5 text-slate-400">{row.timestamp}</td>
                          <td className="p-2.5 text-cyan-300">{row.weight_kg.toFixed(3)} kg</td>
                          <td className="p-2.5 text-slate-300">{row.calibration_factor}</td>
                          <td className="p-2.5">{row.enclosure_open ? '🔴 Open' : '🟢 Sealed'}</td>
                          <td className="p-2.5 font-sans text-slate-300">
                            {row.anomaly_flags?.length ? row.anomaly_flags.join(', ') : 'Normal'}
                          </td>
                          <td className="p-2.5 text-right font-bold text-white">{row.trust_score}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Action Controls Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-800 bg-slate-950/80">
          <button
            onClick={() => {
              onSimulateTamper(device.device_id);
              onClose();
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-semibold transition-all"
          >
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span>Simulate Tamper Event</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onToggleBlock(device.device_id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md ${
                isBlocked
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-rose-600 hover:bg-rose-500 text-white'
              }`}
            >
              {isBlocked ? <CheckCircle2 className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
              <span>{isBlocked ? 'Restore Communication' : 'Restrict & Block Device'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
