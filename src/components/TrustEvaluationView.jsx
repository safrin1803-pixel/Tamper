import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Cpu,
  Wifi,
  Lock,
  Info,
  Activity
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import { fetchDeviceHistory, fetchDeviceTrust } from '../api';

export default function TrustEvaluationView({ devices, settings }) {
  const [selectedDeviceId, setSelectedDeviceId] = useState(
    devices.length > 0 ? devices[0].device_id : 'DEV-001'
  );
  const [historyData, setHistoryData] = useState([]);
  const [trustBreakdown, setTrustBreakdown] = useState(null);

  const selectedDevice = devices.find(d => d.device_id === selectedDeviceId) || devices[0] || {
    device_id: 'DEV-001',
    trust_score: 96.0,
    identity_score: 100.0,
    sensor_score: 98.0,
    network_score: 94.0,
    integrity_score: 92.0,
    status: 'Trusted',
    identity_verified: true
  };

  const trustedThreshold = settings?.trusted_threshold ?? 80;
  const suspiciousThreshold = settings?.suspicious_threshold ?? 50;

  useEffect(() => {
    let active = true;
    async function loadTrustAndHistory() {
      const [histRes, trustRes] = await Promise.all([
        fetchDeviceHistory(selectedDevice.device_id),
        fetchDeviceTrust(selectedDevice.device_id)
      ]);
      if (!active) return;
      if (histRes?.history) setHistoryData(histRes.history);
      if (trustRes) setTrustBreakdown(trustRes);
    }
    loadTrustAndHistory();
    return () => { active = false; };
  }, [selectedDevice.device_id, selectedDevice.trust_score, selectedDevice.status]);

  const currentChartData = historyData.length > 0
    ? historyData
    : [{ time: 'Now', score: selectedDevice.trust_score, event: selectedDevice.status }];

  return (
    <div className="space-y-6">
      {/* Top Banner & Device Picker */}
      <div className="cyber-card p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-blue-400" />
            <span>Trust Evaluation Engine</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Continuous multi-metric trust scoring and real-time behavioral security evaluation
          </p>
        </div>

        {/* Device Dropdown Selector */}
        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-300">Select Instrument:</label>
          <select
            value={selectedDevice.device_id}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono font-bold text-blue-400 focus:outline-none focus:border-blue-500 shadow-sm"
          >
            {devices.map((d) => (
              <option key={d.device_id} value={d.device_id}>
                {d.device_id} - {d.instrument_type} ({d.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Grid: Score Gauge + Parameter Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Circular Gauge Card */}
        <div className="cyber-card p-6 rounded-2xl border border-slate-800 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 font-mono">
            Composite Trust Score
          </div>

          {/* Circular SVG Gauge */}
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="#1E293B"
                strokeWidth="8"
                fill="transparent"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke={
                  selectedDevice.status === 'Trusted'
                    ? '#10B981'
                    : selectedDevice.status === 'Suspicious'
                    ? '#F59E0B'
                    : '#EF4444'
                }
                strokeWidth="8"
                strokeDasharray={`${(selectedDevice.trust_score / 100) * 251.2} 251.2`}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-4xl font-black font-mono text-white tracking-tight">
                {selectedDevice.trust_score}%
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${
                selectedDevice.status === 'Trusted'
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : selectedDevice.status === 'Suspicious'
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
              }`}>
                {selectedDevice.status.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Summary Status text */}
          <div className="mt-4 pt-4 border-t border-slate-800/80 w-full text-center space-y-1">
            <div className={`text-xs font-semibold ${selectedDevice.identity_verified ? 'text-emerald-400' : 'text-rose-400'}`}>
              Identity Verification: {selectedDevice.identity_verified ? 'Verified (HMAC-SHA256)' : 'Failed / Unverified'}
            </div>
            <div className="text-[11px] text-slate-500">
              Protocol State: {selectedDevice.communication_allowed === false || selectedDevice.status === 'Blocked' ? 'Restricted' : 'Active'}
            </div>
          </div>
        </div>

        {/* Individual Trust Parameters Breakdown */}
        <div className="cyber-card p-6 rounded-2xl border border-slate-800 lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            <span>Trust Metric Breakdown Parameters</span>
          </h3>

          <div className="space-y-4">
            {/* Identity */}
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="flex items-center gap-2 text-slate-200">
                  <ShieldCheck className="w-4 h-4 text-blue-400" />
                  <span>Device Identity &amp; Cryptographic Hardware Key (30%)</span>
                </span>
                <span className="font-mono text-blue-400 font-bold">{selectedDevice.identity_score}%</span>
              </div>
              <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden">
                <div className="bg-blue-500 h-full rounded-full transition-all duration-500" style={{ width: `${selectedDevice.identity_score}%` }}></div>
              </div>
            </div>

            {/* Sensor Behaviour */}
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="flex items-center gap-2 text-slate-200">
                  <Cpu className="w-4 h-4 text-emerald-400" />
                  <span>Sensor Behaviour &amp; HX711 Telemetry Consistency (30%)</span>
                </span>
                <span className="font-mono text-emerald-400 font-bold">{selectedDevice.sensor_score}%</span>
              </div>
              <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: `${selectedDevice.sensor_score}%` }}></div>
              </div>
            </div>

            {/* Network Trust */}
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="flex items-center gap-2 text-slate-200">
                  <Wifi className="w-4 h-4 text-cyan-400" />
                  <span>Network Latency &amp; RTC Timing Integrity (20%)</span>
                </span>
                <span className="font-mono text-cyan-400 font-bold">{selectedDevice.network_score}%</span>
              </div>
              <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden">
                <div className="bg-cyan-500 h-full rounded-full transition-all duration-500" style={{ width: `${selectedDevice.network_score}%` }}></div>
              </div>
            </div>

            {/* Security / Integrity */}
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="flex items-center gap-2 text-slate-200">
                  <Lock className="w-4 h-4 text-purple-400" />
                  <span>Security Enclosure &amp; Checksum Integrity (20%)</span>
                </span>
                <span className="font-mono text-purple-400 font-bold">{selectedDevice.integrity_score}%</span>
              </div>
              <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden">
                <div className="bg-purple-500 h-full rounded-full transition-all duration-500" style={{ width: `${selectedDevice.integrity_score}%` }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trust Score History Chart (Recharts) */}
      <div className="cyber-card p-6 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-400" />
              <span>Live Trust Score History ({selectedDevice.device_id})</span>
            </h3>
            <p className="text-xs text-slate-400">
              Live database history of trust evaluation events across operational cycles
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
            <span className="w-3 h-3 rounded-full bg-blue-500 inline-block"></span>
            <span>Trust Score %</span>
          </div>
        </div>

        {/* Recharts Chart Container */}
        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={currentChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
              <XAxis dataKey="time" stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 12 }} />
              <YAxis domain={[0, 100]} stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 12 }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0F172A', borderColor: '#1E293B', borderRadius: '8px' }}
                formatter={(value, _name, props) => [`${value}% (${props?.payload?.event || 'Evaluation'})`, 'Trust Score']}
              />
              <ReferenceLine
                y={trustedThreshold}
                label={{ value: `Trusted Threshold (${trustedThreshold}%)`, fill: '#10B981', fontSize: 10 }}
                stroke="#10B981"
                strokeDasharray="4 4"
              />
              <ReferenceLine
                y={suspiciousThreshold}
                label={{ value: `Blocked Threshold (${suspiciousThreshold}%)`, fill: '#EF4444', fontSize: 10 }}
                stroke="#EF4444"
                strokeDasharray="4 4"
              />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#3B82F6"
                strokeWidth={3}
                dot={{ fill: '#3B82F6', r: 5 }}
                activeDot={{ r: 8, stroke: '#60A5FA', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Live Engine Explanation Box */}
      <div className="p-4 rounded-2xl bg-blue-950/40 border border-blue-800/40 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-200 leading-relaxed">
          <strong className="text-blue-300 font-bold block mb-0.5">Live Trust Engine Assessment ({selectedDevice.device_id}):</strong>
          {trustBreakdown?.explanation || 'Evaluating real-time trust telemetry and cryptographic device status.'}
        </div>
      </div>
    </div>
  );
}
