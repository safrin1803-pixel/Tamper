import React, { useState, useEffect } from 'react';
import { Settings, Sliders, Save, Check, Lock } from 'lucide-react';
import { fetchSettings, updateSettingsApi } from '../api';

export default function SettingsView({ onSettingsSaved }) {
  const [trustedThreshold, setTrustedThreshold] = useState(80);
  const [suspiciousThreshold, setSuspiciousThreshold] = useState(50);
  const [autoBlock, setAutoBlock] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const s = await fetchSettings();
        if (!active || !s) return;
        if (s.trusted_threshold !== undefined) setTrustedThreshold(Number(s.trusted_threshold));
        if (s.suspicious_threshold !== undefined) setSuspiciousThreshold(Number(s.suspicious_threshold));
        if (s.auto_block_enabled !== undefined) setAutoBlock(Boolean(s.auto_block_enabled));
        if (s.alert_notifications !== undefined) setNotifications(Boolean(s.alert_notifications));
      } catch (err) {
        if (active) setErrorMsg('Could not load saved settings from backend.');
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const updated = await updateSettingsApi({
        trusted_threshold: trustedThreshold,
        suspicious_threshold: suspiciousThreshold,
        untrusted_threshold: Number((suspiciousThreshold - 0.1).toFixed(1)),
        auto_block_enabled: autoBlock,
        alert_notifications: notifications
      });
      setSavedSuccess(true);
      if (onSettingsSaved) await onSettingsSaved(updated);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save settings.');
    }
  };

  return (
    <div className="cyber-card p-6 rounded-2xl border border-slate-800 space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-black text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-blue-400" />
          <span>System Settings &amp; Trust Threshold Logic</span>
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Configure security evaluation thresholds, automated device restriction rules, and alerts
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Device Status Logic Threshold Rules Section */}
        <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <span>Configurable Device Status Threshold Rules</span>
          </h3>

          {/* Trusted Rule */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-emerald-500/30 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-emerald-400 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                <span>🟢 TRUSTED STATUS THRESHOLD</span>
              </span>
              <span className="font-mono font-bold text-white text-sm">
                Score &ge; {trustedThreshold}%
              </span>
            </div>
            <p className="text-xs text-slate-400">Action: Communication Allowed</p>
            <input
              type="range"
              min="70"
              max="95"
              value={trustedThreshold}
              onChange={(e) => setTrustedThreshold(Number(e.target.value))}
              className="w-full accent-emerald-500 bg-slate-950"
            />
          </div>

          {/* Suspicious Rule */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-amber-500/30 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-amber-400 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                <span>🟡 SUSPICIOUS STATUS THRESHOLD</span>
              </span>
              <span className="font-mono font-bold text-white text-sm">
                Score {suspiciousThreshold}% &ndash; {trustedThreshold - 1}%
              </span>
            </div>
            <p className="text-xs text-slate-400">Action: Telemetry Monitoring + Warning Alert</p>
            <input
              type="range"
              min="40"
              max="69"
              value={suspiciousThreshold}
              onChange={(e) => setSuspiciousThreshold(Number(e.target.value))}
              className="w-full accent-amber-500 bg-slate-950"
            />
          </div>

          {/* Blocked Rule */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-rose-500/30 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-rose-400 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span>
                <span>🔴 UNTRUSTED / BLOCKED STATUS THRESHOLD</span>
              </span>
              <span className="font-mono font-bold text-white text-sm">
                Score &lt; {suspiciousThreshold}%
              </span>
            </div>
            <p className="text-xs text-slate-400">Action: Communication Restricted + Admin Alert</p>
          </div>
        </div>

        {/* Security Toggles */}
        <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
            <Lock className="w-4 h-4 text-purple-400" />
            <span>Automated Mitigation Toggles</span>
          </h3>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800">
            <div>
              <div className="text-xs font-bold text-white">Automated Device Blocking</div>
              <div className="text-[11px] text-slate-400">Automatically isolate payload bus when score drops &lt; {suspiciousThreshold}%</div>
            </div>
            <input
              type="checkbox"
              checked={autoBlock}
              onChange={(e) => setAutoBlock(e.target.checked)}
              className="w-4 h-4 accent-blue-600 rounded"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800">
            <div>
              <div className="text-xs font-bold text-white">Instant Administrator Notifications</div>
              <div className="text-[11px] text-slate-400">Send high-priority popups upon tamper detection</div>
            </div>
            <input
              type="checkbox"
              checked={notifications}
              onChange={(e) => setNotifications(e.target.checked)}
              className="w-4 h-4 accent-blue-600 rounded"
            />
          </div>
        </div>

        {/* Save Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
          {savedSuccess ? (
            <span className="flex items-center gap-2 text-xs font-bold text-emerald-400">
              <Check className="w-4 h-4" />
              <span>Threshold Settings Saved &amp; Applied to All Devices!</span>
            </span>
          ) : (
            <span></span>
          )}

          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-500/25 transition-all"
          >
            <Save className="w-4 h-4" />
            <span>Save Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
}
