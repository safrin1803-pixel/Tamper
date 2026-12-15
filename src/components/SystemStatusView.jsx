import React, { useState, useEffect } from 'react';
import { Activity, Server, ShieldCheck, Cpu, Bell, Radio, Database } from 'lucide-react';
import { fetchSystemStatus } from '../api';

export default function SystemStatusView() {
  const [sysStatus, setSysStatus] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetchSystemStatus();
        if (active) setSysStatus(res);
      } catch (err) {
        if (active) setSysStatus({ backend: 'Offline' });
      }
    }
    load();
    const interval = setInterval(load, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const isOnline = sysStatus?.backend === 'Online';

  const services = [
    { name: 'Backend REST API', status: sysStatus?.backend || 'Checking...', icon: Server, detail: 'FastAPI v1.0.0' },
    { name: 'Persistent Database', status: sysStatus?.database || 'Checking...', icon: Database, detail: `${sysStatus?.total_devices ?? '-'} Devices` },
    { name: 'Trust Evaluation Engine', status: sysStatus?.trust_evaluation_engine || 'Checking...', icon: ShieldCheck, detail: 'Weighted Multi-Metric' },
    { name: 'Device Authentication', status: sysStatus?.device_authentication || 'Checking...', icon: Cpu, detail: 'Challenge-Response' },
    { name: 'Telemetry Monitoring', status: sysStatus?.monitoring_service || 'Checking...', icon: Radio, detail: 'HX711 + RTC + Seal' },
    { name: 'Audit Log Chain', status: sysStatus?.audit_log_integrity || 'Checking...', icon: Bell, detail: `${sysStatus?.total_audit_events ?? '-'} SHA-256 Events` },
  ];

  return (
    <div className="cyber-card p-6 rounded-2xl border border-slate-800 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Activity className="w-6 h-6 text-emerald-400" />
            <span>Real-Time System Services Health</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Live operational status of legal metrology trust evaluation modules
          </p>
        </div>
        <span className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold font-mono ${
          isOnline
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
            : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
        }`}>
          <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${isOnline ? 'bg-emerald-400' : 'bg-rose-400'}`}></span>
          <span>{isOnline ? 'OPERATIONAL' : 'OFFLINE'}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {services.map((srv, idx) => {
          const Icon = srv.icon;
          const ok = srv.status !== 'Offline' && srv.status !== 'Tampered' && srv.status !== 'Checking...';
          return (
            <div key={idx} className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 flex flex-col justify-between gap-2 hover:border-slate-700 transition-colors">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-white truncate">{srv.name}</span>
                </div>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${
                  ok
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${ok ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                  {srv.status}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800/60">
                <span className="text-slate-400 font-sans text-[10px]">Module: <strong className="text-cyan-400 font-mono">{srv.detail}</strong></span>
                <span className="text-[10px] text-slate-500 font-mono truncate">{sysStatus?.timestamp || ''}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
