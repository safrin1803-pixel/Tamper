import React from 'react';
import { 
  Workflow, 
  UserPlus, 
  ShieldCheck, 
  Radio, 
  Activity, 
  Cpu, 
  Calculator, 
  AlertTriangle, 
  ShieldAlert, 
  Ban, 
  BellRing,
  ArrowDown
} from 'lucide-react';

export default function WorkflowDiagram() {
  const steps = [
    { title: 'Device Registration', desc: 'Onboard instrument ID, MAC, IP & Inspection Unit location', icon: UserPlus, color: 'text-blue-400', border: 'border-blue-500/30' },
    { title: 'Device Authentication', desc: 'Cryptographic identity handshake & hardware key verification', icon: ShieldCheck, color: 'text-indigo-400', border: 'border-indigo-500/30' },
    { title: 'Telemetry Monitoring', desc: 'Continuous stream monitoring from connected HX711/RTC sensors', icon: Radio, color: 'text-cyan-400', border: 'border-cyan-500/30' },
    { title: 'Trust Evaluation', desc: 'Evaluate identity, sensor noise, network latency & physical seal integrity', icon: Activity, color: 'text-emerald-400', border: 'border-emerald-500/30' },
    { title: 'Behaviour Analysis', desc: 'Detect clock drift, anomalous packet delay & calibration shifts', icon: Cpu, color: 'text-teal-400', border: 'border-teal-500/30' },
    { title: 'Trust Score Calculation', desc: 'Generate weighted score (0–100%) and assign Trusted/Suspicious/Blocked state', icon: Calculator, color: 'text-amber-400', border: 'border-amber-500/30' },
    { title: 'Tamper Detection', desc: 'Flag enclosure breach, sensor bypass or unauthenticated parameter edit', icon: AlertTriangle, color: 'text-orange-400', border: 'border-orange-500/30' },
    { title: 'Risk Classification', desc: 'Classify threat level (Low, Moderate, CRITICAL RISK)', icon: ShieldAlert, color: 'text-rose-400', border: 'border-rose-500/30' },
    { title: 'Device Blocking', desc: 'Automatically restrict communication & isolate payload bus', icon: Ban, color: 'text-rose-500', border: 'border-rose-600/50' },
    { title: 'Administrator Alert', desc: 'Dispatch high-priority alert notification to Legal Metrology Officer', icon: BellRing, color: 'text-purple-400', border: 'border-purple-500/30' },
  ];

  return (
    <div className="cyber-card p-6 rounded-2xl border border-slate-800 space-y-6">
      <div>
        <h2 className="text-xl font-black text-white flex items-center gap-2">
          <Workflow className="w-6 h-6 text-blue-400" />
          <span>Complete System Workflow Architecture</span>
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          End-to-end security lifecycle from instrument registration to automated threat isolation
        </p>
      </div>

      <div className="flex flex-col items-center max-w-2xl mx-auto space-y-2 py-4">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <React.Fragment key={idx}>
              <div className={`w-full p-4 rounded-xl bg-slate-950/80 border ${step.border} flex items-center justify-between gap-4 transition-all hover:scale-[1.01]`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl bg-slate-900 ${step.color} shrink-0`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-500">
                        STEP {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h4 className="text-sm font-bold text-white">{step.title}</h4>
                    </div>
                    <p className="text-xs text-slate-400">{step.desc}</p>
                  </div>
                </div>
                <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 ${step.color}`}>
                  STAGE {idx + 1}
                </span>
              </div>

              {idx < steps.length - 1 && (
                <ArrowDown className="w-4 h-4 text-blue-500/60 my-1 animate-pulse" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
