import React, { useState } from 'react';
import { 
  AlertOctagon, 
  AlertTriangle, 
  CheckCircle2, 
  Search, 
  Bell, 
  Check, 
  Clock, 
  Shield 
} from 'lucide-react';

export default function TamperAlertsView({ alerts, onAcknowledge }) {
  const [severityFilter, setSeverityFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredAlerts = alerts.filter(a => {
    const matchesSev = severityFilter === 'all' || a.severity.toLowerCase() === severityFilter.toLowerCase();
    const matchesSearch = 
      a.device_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.event.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSev && matchesSearch;
  });

  const getAlertIcon = (severity) => {
    switch (severity.toLowerCase()) {
      case 'critical':
        return <AlertOctagon className="w-5 h-5 text-rose-500 shrink-0" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />;
      case 'normal':
        return <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />;
      default:
        return <Bell className="w-5 h-5 text-blue-400 shrink-0" />;
    }
  };

  const getSeverityBadge = (severity) => {
    switch (severity.toLowerCase()) {
      case 'critical':
        return <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40 text-[10px] font-extrabold uppercase font-mono">Critical</span>;
      case 'warning':
        return <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/40 text-[10px] font-extrabold uppercase font-mono">Warning</span>;
      case 'normal':
        return <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-extrabold uppercase font-mono">Normal</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="cyber-card p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <AlertOctagon className="w-6 h-6 text-purple-400" />
            <span>Tamper Alerts Feed</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time security notifications, identity flags, and automated intervention logs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search alert by device or event..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-56"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center p-1 rounded-xl bg-slate-950/80 border border-slate-800">
            {['all', 'critical', 'warning', 'normal'].map((sev) => (
              <button
                key={sev}
                onClick={() => setSeverityFilter(sev)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${
                  severityFilter === sev
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Alert Stream */}
      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
          <div className="cyber-card p-12 text-center text-slate-500 font-medium rounded-2xl border border-slate-800">
            No tamper security alerts match the selected filter.
          </div>
        ) : (
          filteredAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`cyber-card p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                alert.severity === 'critical'
                  ? 'border-rose-500/40 bg-rose-950/20'
                  : alert.severity === 'warning'
                  ? 'border-amber-500/30 bg-amber-950/10'
                  : 'border-slate-800 bg-slate-900/60'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5">{getAlertIcon(alert.severity)}</div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-sm text-cyan-400">
                      {alert.device_id}
                    </span>
                    {getSeverityBadge(alert.severity)}
                    <span className="text-xs text-slate-400 font-mono">
                      {alert.time} ({alert.date})
                    </span>
                  </div>
                  <p className="text-xs font-medium text-white mt-1">
                    {alert.event}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-400 mt-1.5">
                    <span>Trust Score: <strong className="text-white">{alert.trust_score}%</strong></span>
                    <span>•</span>
                    <span>Status: <strong className="text-white">{alert.status}</strong></span>
                    <span>•</span>
                    <span>Action: <strong className="text-slate-300">{alert.action_taken}</strong></span>
                  </div>
                </div>
              </div>

              {/* Acknowledge Button */}
              <div className="shrink-0 flex items-center justify-end">
                {alert.acknowledged ? (
                  <span className="flex items-center gap-1.5 text-xs text-slate-500 font-medium px-3 py-1.5 rounded-xl bg-slate-950/60 border border-slate-800">
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Acknowledged</span>
                  </span>
                ) : (
                  <button
                    onClick={() => onAcknowledge(alert.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-xs font-semibold transition-all"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Acknowledge</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
