import React, { useState, useEffect } from 'react';
import { ShieldCheck, Bell, User, Zap, AlertTriangle, LogOut } from 'lucide-react';

export default function Header({ currentUser, onLogout, onSimulateTamper }) {
  const [currentDateTime, setCurrentDateTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const dateOptions = { day: '2-digit', month: 'long', year: 'numeric' };
      const dateStr = now.toLocaleDateString('en-GB', dateOptions);
      const timeStr = now.toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setCurrentDateTime(`${dateStr} | ${timeStr}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-6 py-3.5 sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4">
      {/* Title & Subtitle */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-400">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold tracking-tight text-white uppercase font-mono">
              TRUSTWEIGH
            </h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
              v2.4 Govt Metrology
            </span>
          </div>
          <p className="text-xs text-slate-400 font-medium">
            Trust Evaluation & Tamper Detection Dashboard
          </p>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Interactive Live Demo Simulation Trigger */}
        <button
          onClick={onSimulateTamper}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-semibold transition-all shadow-sm active:scale-95"
          title="Simulate hardware tampering event on DEV-004 for live demonstration"
        >
          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 animate-bounce" />
          <span>Simulate Tamper Event</span>
        </button>

        {/* Dynamic Date & Time */}
        <div className="px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-xs font-mono text-cyan-400 shadow-inner flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
          <span>{currentDateTime || 'Loading Time...'}</span>
        </div>

        {/* System Online Badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium">
          <div className="dot-live"></div>
          <span>System Online</span>
        </div>

        {/* Logged in Admin User Badge & Logout */}
        <div className="flex items-center gap-3 pl-3 border-l border-slate-800">
          <div className="w-9 h-9 rounded-full bg-blue-600/30 border border-blue-500/50 flex items-center justify-center text-blue-300 font-bold text-xs shadow-md font-mono">
            {currentUser?.name ? currentUser.name.split(' ').map(n => n[0]).join('').slice(0, 2) : 'LM'}
          </div>
          <div className="hidden sm:block">
            <div className="text-xs font-bold text-white leading-tight">
              {currentUser?.name || 'Rajesh Sharma'}
            </div>
            <div className="text-[10px] text-slate-400 font-mono">
              {currentUser?.badge_number || 'LMO-TN-2026-88'}
            </div>
          </div>

          <button
            onClick={onLogout}
            className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-400 border border-slate-700 transition-colors ml-1"
            title="Logout from Admin Session"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
