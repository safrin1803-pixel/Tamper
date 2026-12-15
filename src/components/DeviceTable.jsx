import React, { useState } from 'react';
import { 
  Search, 
  Eye, 
  ShieldAlert, 
  Ban, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowUpDown,
  Zap,
  Filter
} from 'lucide-react';

export default function DeviceTable({ 
  devices, 
  onViewDevice, 
  onToggleBlock, 
  onSimulateTamper 
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortAsc, setSortAsc] = useState(false);

  // Filter devices based on search and status
  let filteredDevices = devices.filter(device => {
    const matchesSearch = 
      device.device_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      device.instrument_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      device.location.toLowerCase().includes(searchTerm.toLowerCase());
      
    const matchesStatus = 
      statusFilter === 'All' || 
      device.status.toLowerCase() === statusFilter.toLowerCase();
      
    return matchesSearch && matchesStatus;
  });

  // Sort by Trust Score
  filteredDevices.sort((a, b) => {
    return sortAsc ? a.trust_score - b.trust_score : b.trust_score - a.trust_score;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Trusted':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full badge-trusted text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            Trusted
          </span>
        );
      case 'Suspicious':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full badge-suspicious text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
            Suspicious
          </span>
        );
      case 'Blocked':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full badge-blocked text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
            Blocked
          </span>
        );
      default:
        return null;
    }
  };

  const getTrustProgressColor = (score) => {
    if (score >= 80) return 'bg-emerald-500';
    if (score >= 50) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  return (
    <div className="cyber-card rounded-2xl border border-slate-800 p-6 overflow-hidden">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <span>📡 Device Monitoring Console</span>
            <span className="text-xs font-normal text-slate-400">({filteredDevices.length} Instruments)</span>
          </h2>
          <p className="text-xs text-slate-400">
            Real-time metrology instrument authentication, identity verification & telemetry state
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search Device ID, Type, Location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors w-64"
            />
          </div>

          {/* Status Filter Tabs */}
          <div className="flex items-center p-1 rounded-xl bg-slate-950/80 border border-slate-800">
            {['All', 'Trusted', 'Suspicious', 'Blocked'].map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  statusFilter === tab
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Sort Button */}
          <button
            onClick={() => setSortAsc(!sortAsc)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-medium text-slate-300 hover:border-slate-700 transition-colors"
            title="Sort by Trust Score"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-blue-400" />
            <span>Score {sortAsc ? '↑' : '↓'}</span>
          </button>
        </div>
      </div>

      {/* Monitoring Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider bg-slate-950/50">
              <th className="py-3.5 px-4">Device ID</th>
              <th className="py-3.5 px-4">Instrument</th>
              <th className="py-3.5 px-4">Trust Score</th>
              <th className="py-3.5 px-4">Last Updated</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filteredDevices.length === 0 ? (
              <tr>
                <td colSpan="6" className="py-8 text-center text-slate-500 font-medium">
                  No measuring instruments found matching criteria.
                </td>
              </tr>
            ) : (
              filteredDevices.map((dev) => (
                <tr 
                  key={dev.device_id}
                  className="hover:bg-slate-800/40 transition-colors group"
                >
                  {/* Device ID & Location */}
                  <td className="py-4 px-4 font-mono font-bold text-white">
                    <div className="flex items-center gap-2">
                      <span className="text-blue-400">{dev.device_id}</span>
                      {dev.status === 'Blocked' && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40">
                          TAMPERED
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-sans font-normal text-slate-400">
                      {dev.location}
                    </div>
                  </td>

                  {/* Instrument Type */}
                  <td className="py-4 px-4 font-medium text-slate-200">
                    <div>{dev.instrument_type}</div>
                    <div className="text-[11px] font-mono text-slate-500">
                      MAC: {dev.mac_address}
                    </div>
                  </td>

                  {/* Trust Score with Gauge Bar */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-sm text-white w-12">
                        {dev.trust_score}%
                      </span>
                      <div className="w-24 bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${getTrustProgressColor(dev.trust_score)}`}
                          style={{ width: `${dev.trust_score}%` }}
                        ></div>
                      </div>
                    </div>
                  </td>

                  {/* Last Updated */}
                  <td className="py-4 px-4 text-slate-400 font-mono text-[11px]">
                    {dev.last_updated}
                  </td>

                  {/* Status Badge */}
                  <td className="py-4 px-4">
                    {getStatusBadge(dev.status)}
                  </td>

                  {/* Action Buttons */}
                  <td className="py-4 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => onViewDevice(dev)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-xs font-semibold transition-all"
                        title="View Instrument Telemetry Details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>

                      <button
                        onClick={() => onToggleBlock(dev.device_id)}
                        className={`p-1.5 rounded-lg border text-xs font-semibold transition-all ${
                          dev.status === 'Blocked'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-300 border-rose-500/30 hover:bg-rose-500/30'
                        }`}
                        title={dev.status === 'Blocked' ? 'Unblock Device Communication' : 'Restrict Device Communication'}
                      >
                        <Ban className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
