import React, { useState } from 'react';
import { X, ShieldPlus, Check, Cpu, MapPin, Network, Hash } from 'lucide-react';

export default function AddDeviceModal({ isOpen, onClose, onRegister }) {
  const [formData, setFormData] = useState({
    device_id: 'DEV-006',
    instrument_type: 'Digital Weighing Instrument',
    sensor_id: 'HX711-006',
    mac_address: 'AA:BB:CC:DD:EE:06',
    ip_address: '192.168.1.106',
    location: 'Inspection Unit - Chennai',
  });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onRegister(formData);
    onClose();
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const currentDateStr = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <ShieldPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Register New Instrument</h3>
              <p className="text-xs text-slate-400">Legal Metrology Device Identity Onboarding</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Device ID */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-blue-400" />
                <span>Device ID</span>
              </label>
              <input
                type="text"
                name="device_id"
                required
                value={formData.device_id}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
                placeholder="DEV-005"
              />
            </div>

            {/* Instrument Type */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-blue-400" />
                <span>Instrument Type</span>
              </label>
              <select
                name="instrument_type"
                value={formData.instrument_type}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="Digital Weighing Instrument">Digital Weighing Instrument</option>
                <option value="Measuring Instrument">Measuring Instrument</option>
                <option value="Electronic Scale">Electronic Scale</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Sensor ID */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                <span>Sensor ID</span>
              </label>
              <input
                type="text"
                name="sensor_id"
                required
                value={formData.sensor_id}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
                placeholder="HX711-005"
              />
            </div>

            {/* MAC Address */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <Network className="w-3.5 h-3.5 text-indigo-400" />
                <span>MAC Address</span>
              </label>
              <input
                type="text"
                name="mac_address"
                required
                value={formData.mac_address}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
                placeholder="AA:BB:CC:DD:EE:05"
              />
            </div>

            {/* IP Address */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <Network className="w-3.5 h-3.5 text-indigo-400" />
                <span>IP Address</span>
              </label>
              <input
                type="text"
                name="ip_address"
                required
                value={formData.ip_address}
                onChange={handleChange}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
                placeholder="192.168.1.105"
              />
            </div>

            {/* Registration Date (Auto) */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Registration Date (Auto)
              </label>
              <input
                type="text"
                disabled
                value={currentDateStr}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/50 border border-slate-800/60 text-xs font-mono text-slate-400 cursor-not-allowed"
              />
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              <span>Inspection Location</span>
            </label>
            <input
              type="text"
              name="location"
              required
              value={formData.location}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500"
              placeholder="Inspection Unit - Chennai"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-500/25 transition-all"
            >
              <Check className="w-4 h-4" />
              <span>Register Device</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
