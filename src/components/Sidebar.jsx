import React from 'react';
import { 
  LayoutDashboard, 
  Radio, 
  ShieldAlert, 
  AlertOctagon, 
  History, 
  PlusCircle, 
  Settings, 
  CheckCircle2,
  Workflow
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, onOpenAddDevice, activeAlertCount }) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'devices', label: 'Device Monitoring', icon: Radio },
    { id: 'trust', label: 'Trust Evaluation', icon: ShieldAlert },
    { id: 'alerts', label: 'Tamper Alerts', icon: AlertOctagon, badge: activeAlertCount > 0 ? activeAlertCount : null },
    { id: 'events', label: 'Event History', icon: History },
    { id: 'workflow', label: 'Security Workflow', icon: Workflow },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-slate-900/95 border-r border-slate-800 flex flex-col justify-between shrink-0 select-none">
      {/* Navigation Links */}
      <div className="p-4 space-y-1 overflow-y-auto">
        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 mb-2 font-mono">
          Main Console
        </div>
        
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/40 shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white animate-pulse">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Add Device Button Action */}
        <div className="pt-4 mt-4 border-t border-slate-800/80">
          <button
            onClick={onOpenAddDevice}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-blue-500/25 transition-all transform active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Add Device</span>
          </button>
        </div>
      </div>

      {/* Bottom System Status Widget */}
      <div className="p-4 m-3 rounded-2xl bg-slate-950/80 border border-slate-800/80">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-semibold text-slate-300">System Status</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>All Systems Operational</span>
        </div>
        <p className="text-[10px] text-slate-500 mt-1 font-mono">
          Engine latency: 12ms | RTC Sync: OK
        </p>
      </div>
    </aside>
  );
}
