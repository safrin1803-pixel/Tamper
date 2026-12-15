import React from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Ban,
  ArrowRight,
  CheckCircle2,
  Lock,
  XCircle
} from 'lucide-react';

export default function TamperDetectionView({ devices, alerts, onToggleBlock }) {
  const compromisedDevice =
    devices.find(d => d.status === 'Blocked') ||
    devices.find(d => d.status === 'Suspicious') ||
    null;

  const latestAlert = compromisedDevice
    ? (alerts || []).find(a => a.device_id === compromisedDevice.device_id)
    : null;

  const isBlocked = compromisedDevice?.status === 'Blocked';
  const isSuspicious = compromisedDevice?.status === 'Suspicious';

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="cyber-card p-6 rounded-2xl border border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <ShieldAlert className={`w-6 h-6 ${compromisedDevice ? 'text-rose-500 animate-pulse' : 'text-emerald-400'}`} />
            <span>Tamper Detection &amp; Automated Prevention Console</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Hardware seal monitoring, clock manipulation detection, and automated instrument isolation
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold font-mono">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
          <span>Security Engine: ACTIVE</span>
        </div>
      </div>

      {!compromisedDevice ? (
        <div className="p-6 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 flex items-center gap-4">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 shrink-0" />
          <div>
            <div className="text-sm font-bold text-emerald-300">All Registered Instruments Verified &amp; Trusted</div>
            <p className="text-xs text-slate-300 mt-0.5">
              No active tampering, enclosure breach, or identity spoofing detected across connected instruments.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Dynamic Alert Banner */}
          <div className={`p-5 rounded-2xl border shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
            isBlocked
              ? 'bg-gradient-to-r from-rose-950/90 via-slate-900 to-rose-950/90 border-rose-500/60'
              : 'bg-gradient-to-r from-amber-950/80 via-slate-900 to-amber-950/80 border-amber-500/60'
          }`}>
            <div className="flex items-start gap-3.5">
              <div className={`p-3 rounded-xl border shadow shrink-0 mt-0.5 ${
                isBlocked
                  ? 'bg-rose-600/25 text-rose-400 border-rose-500/50'
                  : 'bg-amber-600/25 text-amber-400 border-amber-500/50'
              }`}>
                <AlertTriangle className="w-6 h-6 animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-sm font-extrabold tracking-wider font-mono uppercase ${
                    isBlocked ? 'text-rose-400' : 'text-amber-400'
                  }`}>
                    {isBlocked ? '🚨 TAMPERING DETECTED' : '⚠️ SUSPICIOUS ANOMALY'}
                  </span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded text-white shadow font-mono ${
                    isBlocked ? 'bg-rose-600' : 'bg-amber-600'
                  }`}>
                    {isBlocked ? 'CRITICAL RISK' : 'WARNING'}
                  </span>
                </div>
                <p className="text-xs font-medium text-white leading-relaxed">
                  {latestAlert?.event || 'Hardware or telemetry integrity anomaly'} on device{' '}
                  <strong className="font-mono text-cyan-300 font-bold">{compromisedDevice.device_id}</strong>
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-slate-300 pt-0.5">
                  <span>Location: <strong className="text-white">{compromisedDevice.location}</strong></span>
                  <span className="text-slate-600">|</span>
                  <span>Updated: <strong className="text-slate-200">{compromisedDevice.last_updated}</strong></span>
                </div>
              </div>
            </div>

            <button
              onClick={() => onToggleBlock(compromisedDevice.device_id)}
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md shadow-rose-600/30 transition-all shrink-0 active:scale-95 flex items-center gap-2"
            >
              <Ban className="w-4 h-4" />
              <span>{isBlocked ? 'Restore Device Communication' : 'Restrict Device'}</span>
            </button>
          </div>

          {/* Compromised Device Detailed Event Card */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="cyber-card p-6 rounded-2xl border border-rose-500/30 space-y-4">
              <h3 className="text-sm font-bold text-rose-400 uppercase tracking-wider font-mono flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-500" />
                <span>Security Incident Report</span>
              </h3>

              <div className="space-y-3 font-mono text-xs">
                <div className="flex justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-slate-400 font-sans">Target Device:</span>
                  <span className="font-bold text-cyan-400">{compromisedDevice.device_id}</span>
                </div>

                <div className="flex justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-slate-400 font-sans">Identity Verified:</span>
                  <span className={`font-bold ${compromisedDevice.identity_verified ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {compromisedDevice.identity_verified ? 'Verified' : 'Failed'}
                  </span>
                </div>

                <div className="flex justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-slate-400 font-sans">Trust Score:</span>
                  <span className="font-bold text-rose-400">{compromisedDevice.trust_score}%</span>
                </div>

                <div className="flex justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-slate-400 font-sans">Risk Classification:</span>
                  <span className="font-bold text-rose-400">{isBlocked ? 'CRITICAL' : 'ELEVATED'}</span>
                </div>

                <div className="flex justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-slate-400 font-sans">Current Status:</span>
                  <span className="font-bold text-rose-400">{compromisedDevice.status.toUpperCase()}</span>
                </div>

                <div className="flex justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-slate-400 font-sans">Mitigation Action:</span>
                  <span className="font-bold text-amber-400">
                    {compromisedDevice.communication_allowed ? 'Monitoring Active' : 'Communication Restricted'}
                  </span>
                </div>
              </div>
            </div>

            {/* Prevention Status Cards */}
            <div className="cyber-card p-6 rounded-2xl border border-slate-800 lg:col-span-2 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <span>Automated Tamper Prevention Status</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-950/80 border border-rose-500/30 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                    🚨
                  </div>
                  <div>
                    <div className="text-xs font-bold text-rose-400">Detection</div>
                    <div className="text-xs text-white font-medium">
                      {isBlocked ? '🔴 Tampering Detected' : '🟡 Telemetry Anomaly'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Enclosure Seal: {compromisedDevice.enclosure_sealed ? 'Intact' : 'Breached'} | Sensor: {compromisedDevice.sensor_score}%
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/80 border border-rose-500/30 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                    📊
                  </div>
                  <div>
                    <div className="text-xs font-bold text-rose-400">Trust Evaluation</div>
                    <div className="text-xs text-white font-medium">
                      {isBlocked ? '🔴 Trust Score Below Threshold' : '🟡 Trust Score Degraded'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Current score: {compromisedDevice.trust_score}%
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/80 border border-rose-500/30 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                    🔒
                  </div>
                  <div>
                    <div className="text-xs font-bold text-rose-400">Prevention Protocol</div>
                    <div className="text-xs text-white font-medium">
                      {compromisedDevice.communication_allowed ? '🟡 Telemetry Under Audit' : '🔴 Device Communication Blocked'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {compromisedDevice.communication_allowed ? 'Elevated verification active' : 'Instrument payload bus isolated'}
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/80 border border-rose-500/30 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                    🔔
                  </div>
                  <div>
                    <div className="text-xs font-bold text-rose-400">Alert System</div>
                    <div className="text-xs text-white font-medium">🚨 Administrator Alert Generated</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {isSuspicious ? 'Warning logged in SHA-256 chain' : 'Dispatched to Metrology Officer'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Visual Workflow Pipeline Diagram */}
      <div className="cyber-card p-6 rounded-2xl border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
          End-to-End Prevention Pipeline Architecture
        </h3>

        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-950/80 border border-slate-800">
          <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800">
            <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold">1</span>
            <span className="text-xs font-bold text-white">Detection</span>
          </div>

          <ArrowRight className="w-4 h-4 text-slate-500 hidden sm:block" />

          <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800">
            <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-bold">2</span>
            <span className="text-xs font-bold text-white">Trust Evaluation</span>
          </div>

          <ArrowRight className="w-4 h-4 text-slate-500 hidden sm:block" />

          <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800">
            <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-xs font-bold">3</span>
            <span className="text-xs font-bold text-white">Risk Classification</span>
          </div>

          <ArrowRight className="w-4 h-4 text-slate-500 hidden sm:block" />

          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/20 border border-rose-500/40">
            <span className="w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs font-bold">4</span>
            <span className="text-xs font-bold text-rose-300">Device Blocking</span>
          </div>

          <ArrowRight className="w-4 h-4 text-slate-500 hidden sm:block" />

          <div className="flex items-center gap-2 p-3 rounded-xl bg-purple-500/20 border border-purple-500/40">
            <span className="w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center text-xs font-bold">5</span>
            <span className="text-xs font-bold text-purple-300">Administrator Alert</span>
          </div>
        </div>
      </div>
    </div>
  );
}
