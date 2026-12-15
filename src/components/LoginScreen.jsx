import React, { useState } from 'react';
import {
  ShieldCheck,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Zap,
  KeyRound
} from 'lucide-react';

export default function LoginScreen({ onLoginSuccess }) {
  const [username, setUsername] = useState('admin@metrology.gov.in');
  const [password, setPassword] = useState('admin123');
  const [role, setRole] = useState('Senior Legal Metrology Officer (Admin)');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const performLogin = async (u, p, r) => {
    setErrorMsg('');
    if (!u || !p) {
      setErrorMsg('Please enter both Admin ID/Email and Password.');
      return;
    }
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, password: p, role: r })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Invalid Government Admin Credentials');
      }

      setIsLoading(false);
      onLoginSuccess(data);
    } catch (err) {
      setIsLoading(false);
      setErrorMsg(err.message || 'Authentication failed. Check backend server connection.');
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    await performLogin(username, password, role);
  };

  const handleQuickDemoLogin = async () => {
    setUsername('admin@metrology.gov.in');
    setPassword('admin123');
    setRole('Senior Legal Metrology Officer (Admin)');
    await performLogin('admin@metrology.gov.in', 'admin123', 'Senior Legal Metrology Officer (Admin)');
  };

  return (
    <div className="min-h-screen bg-[#080C14] text-slate-100 flex flex-col items-center justify-center p-4 relative overflow-hidden select-none">
      {/* Background Animated Cyber Mesh Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 left-1/3 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main Login Container Card */}
      <div className="w-full max-w-md cyber-card p-8 rounded-3xl border border-slate-800 shadow-2xl relative z-10 space-y-6 animate-fadeIn">
        {/* Header Logo & Title */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-3.5 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/40 shadow-lg shadow-blue-500/10 mb-2">
            <ShieldCheck className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white uppercase font-mono">
            TRUSTWEIGH
          </h1>
          <div className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30 inline-block font-mono">
            Govt Metrology Admin Portal
          </div>
          <p className="text-xs text-slate-400 font-medium pt-1">
            Trust Evaluation & Tamper Detection Control Center
          </p>
        </div>

        {/* Invalid Feedback Alert */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          {/* Admin Email / ID */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-400" />
              <span>Admin Username / Officer ID</span>
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
              placeholder="admin@metrology.gov.in"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
              <span>Security Password</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-4 pr-10 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Login Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-blue-500/25 transition-all transform active:scale-95 mt-4 disabled:opacity-60"
          >
            <span>{isLoading ? 'Verifying Admin Credentials...' : 'Authenticate & Access Admin Dashboard'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Demo Shortcut */}
        <div className="pt-3 border-t border-slate-800/80 text-center space-y-2">
          <button
            type="button"
            onClick={handleQuickDemoLogin}
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold transition-all"
          >
            <Zap className="w-3.5 h-3.5 text-emerald-400 animate-bounce" />
            <span>⚡ Quick Admin Demo Access</span>
          </button>

          <p className="text-[10px] text-slate-500 leading-relaxed font-mono">
            Authorized Legal Metrology Officers Only. Demo accounts: admin@metrology.gov.in / admin123 or officer / admin.
          </p>
        </div>
      </div>
    </div>
  );
}
