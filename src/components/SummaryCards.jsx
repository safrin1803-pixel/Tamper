import React from 'react';
import { 
  Server, 
  ShieldCheck, 
  AlertTriangle, 
  Ban, 
  Percent, 
  BellRing,
  TrendingUp,
  TrendingDown
} from 'lucide-react';

export default function SummaryCards({ devices, alerts }) {
  const total = devices.length;
  const trusted = devices.filter(d => d.status === 'Trusted').length;
  const suspicious = devices.filter(d => d.status === 'Suspicious').length;
  const blocked = devices.filter(d => d.status === 'Blocked').length;
  
  const avgTrust = total > 0 
    ? (devices.reduce((acc, d) => acc + d.trust_score, 0) / total).toFixed(1) 
    : '87.4';

  const activeAlertsCount = alerts ? alerts.filter(a => !a.acknowledged).length : 3;

  const cards = [
    {
      title: 'Total Devices',
      value: String(total).padStart(2, '0'),
      icon: Server,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/30',
      trend: '+1 Registered',
      trendColor: 'text-blue-400'
    },
    {
      title: 'Trusted Devices',
      value: String(trusted).padStart(2, '0'),
      icon: ShieldCheck,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/30',
      trend: '80% Operational',
      trendColor: 'text-emerald-400'
    },
    {
      title: 'Suspicious Devices',
      value: String(suspicious).padStart(2, '0'),
      icon: AlertTriangle,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/30',
      trend: 'Under Monitoring',
      trendColor: 'text-amber-400'
    },
    {
      title: 'Blocked Devices',
      value: String(blocked).padStart(2, '0'),
      icon: Ban,
      color: 'text-rose-400',
      bgColor: 'bg-rose-500/10',
      borderColor: 'border-rose-500/30',
      trend: 'Tamper Prevention',
      trendColor: 'text-rose-400'
    },
    {
      title: 'Average Trust Score',
      value: `${avgTrust}%`,
      icon: Percent,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
      borderColor: 'border-cyan-500/30',
      trend: 'High Integrity',
      trendColor: 'text-cyan-400'
    },
    {
      title: 'Active Tamper Alerts',
      value: String(activeAlertsCount).padStart(2, '0'),
      icon: BellRing,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/30',
      trend: activeAlertsCount > 0 ? 'Requires Review' : 'Clean Log',
      trendColor: activeAlertsCount > 0 ? 'text-rose-400' : 'text-slate-400'
    }
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className={`cyber-card p-3.5 rounded-2xl border ${card.borderColor} transition-all duration-300 hover:translate-y-[-2px] hover:shadow-lg flex flex-col justify-between`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-slate-400 tracking-tight leading-tight truncate">
                {card.title}
              </span>
              <div className={`p-1.5 rounded-lg ${card.bgColor} ${card.color} shrink-0 ml-1`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
            </div>
            
            <div className="flex items-baseline justify-between mt-1 pt-1 border-t border-slate-800/40">
              <span className="text-xl font-black text-white font-mono tracking-tight">
                {card.value}
              </span>
              <span className={`text-[9px] font-bold ${card.trendColor} px-1 py-0.5 rounded bg-slate-900/60 border border-slate-800 shrink-0 truncate max-w-[85px]`}>
                {card.trend}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
