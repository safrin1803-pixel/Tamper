import React, { useState } from 'react';
import { History, Search, ShieldCheck, ShieldAlert, CheckCircle2, Lock } from 'lucide-react';
import { verifyEventLogIntegrity } from '../api';

export default function EventHistoryView({ events, devices }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [integrityReport, setIntegrityReport] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const filteredEvents = events.filter(e => {
    const matchesSearch =
      e.event.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.device_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.event_hash || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDevice = deviceFilter === 'all' || e.device_id === deviceFilter;
    const matchesSeverity = severityFilter === 'all' || e.severity.toLowerCase() === severityFilter.toLowerCase();

    return matchesSearch && matchesDevice && matchesSeverity;
  });

  const handleVerifyIntegrity = async () => {
    setVerifying(true);
    try {
      const report = await verifyEventLogIntegrity();
      setIntegrityReport(report);
    } catch (err) {
      setIntegrityReport({ valid: false, reason: err.message });
    } finally {
      setVerifying(false);
    }
  };

  const getActionBadge = (action, severity) => {
    if (severity === 'critical') {
      return <span className="px-2.5 py-1 rounded-full badge-blocked text-[11px] font-bold">{action}</span>;
    }
    if (severity === 'warning') {
      return <span className="px-2.5 py-1 rounded-full badge-suspicious text-[11px] font-bold">{action}</span>;
    }
    return <span className="px-2.5 py-1 rounded-full badge-trusted text-[11px] font-bold">{action}</span>;
  };

  return (
    <div className="cyber-card p-6 rounded-2xl border border-slate-800 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <History className="w-6 h-6 text-blue-400" />
            <span>Secure Hash-Chained Event Audit Log</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Persistent SQLite audit trail linked with SHA-256 cryptographic hashes to detect log tampering
          </p>
        </div>

        {/* Filter & Integrity Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleVerifyIntegrity}
            disabled={verifying}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition-all"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{verifying ? 'Verifying Chain...' : 'Verify Log Chain Integrity'}</span>
          </button>

          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search event or hash..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-52"
            />
          </div>

          {/* Device Filter Dropdown */}
          <select
            value={deviceFilter}
            onChange={(e) => setDeviceFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Devices</option>
            {devices.map(d => (
              <option key={d.device_id} value={d.device_id}>{d.device_id}</option>
            ))}
          </select>

          {/* Severity Filter Dropdown */}
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Severity</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="normal">Normal</option>
          </select>
        </div>
      </div>

      {/* Cryptographic Chain Verification Banner */}
      {integrityReport && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-xs ${
            integrityReport.valid
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {integrityReport.valid ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
            )}
            <div>
              <div className="font-bold">
                {integrityReport.valid
                  ? `Chain Verified: ${integrityReport.verified_count}/${integrityReport.total_events} records intact`
                  : `Integrity Breach Detected at ${integrityReport.broken_event_id || 'Unknown'}`}
              </div>
              <div className="font-mono text-[11px] opacity-80">
                {integrityReport.reason}
                {integrityReport.latest_hash ? ` | Head Hash: ${integrityReport.latest_hash.slice(0, 16)}...` : ''}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Audit Log Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider bg-slate-950/60">
              <th className="py-3.5 px-4">Date &amp; Time</th>
              <th className="py-3.5 px-4">Device</th>
              <th className="py-3.5 px-4">Event</th>
              <th className="py-3.5 px-4">Trust Score</th>
              <th className="py-3.5 px-4">SHA-256 Chain Hash</th>
              <th className="py-3.5 px-4 text-right">Action Taken</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filteredEvents.length === 0 ? (
              <tr>
                <td colSpan="6" className="py-8 text-center text-slate-500">
                  No event records found matching search filters.
                </td>
              </tr>
            ) : (
              filteredEvents.map((evt) => (
                <tr key={evt.id} className="hover:bg-slate-800/40 transition-colors font-mono">
                  <td className="py-3.5 px-4 text-slate-300">
                    <div>{evt.date}</div>
                    <div className="text-[11px] text-slate-500">{evt.time}</div>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-cyan-400">{evt.device_id}</td>
                  <td className="py-3.5 px-4 font-sans font-medium text-white">{evt.event}</td>
                  <td className="py-3.5 px-4 font-bold text-slate-200">{evt.trust_score}%</td>
                  <td className="py-3.5 px-4 text-[11px] text-slate-400">
                    <div className="flex items-center gap-1.5 text-emerald-400">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span title={evt.event_hash}>{evt.event_hash ? `${evt.event_hash.slice(0, 14)}...` : 'N/A'}</span>
                    </div>
                    {evt.prev_hash && (
                      <div className="text-[10px] text-slate-500" title={evt.prev_hash}>
                        prev: {evt.prev_hash.slice(0, 10)}...
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right font-sans">
                    {getActionBadge(evt.action, evt.severity)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
