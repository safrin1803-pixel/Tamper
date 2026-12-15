import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import SummaryCards from './components/SummaryCards';
import DeviceTable from './components/DeviceTable';
import AddDeviceModal from './components/AddDeviceModal';
import DeviceDetailModal from './components/DeviceDetailModal';
import TrustEvaluationView from './components/TrustEvaluationView';
import TamperDetectionView from './components/TamperDetectionView';
import TamperAlertsView from './components/TamperAlertsView';
import EventHistoryView from './components/EventHistoryView';
import SystemStatusView from './components/SystemStatusView';
import SettingsView from './components/SettingsView';
import WorkflowDiagram from './components/WorkflowDiagram';
import LoginScreen from './components/LoginScreen';

import {
  fetchDevices,
  registerDevice as registerDeviceApi,
  toggleDeviceBlock as toggleBlockApi,
  simulateTamperEvent as simulateTamperApi,
  fetchAlerts,
  acknowledgeAlertApi,
  fetchEvents,
  fetchSettings
} from './api';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [devices, setDevices] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [events, setEvents] = useState([]);
  const [settings, setSettings] = useState({ trusted_threshold: 80, suspicious_threshold: 50 });

  const [isAddDeviceOpen, setIsAddDeviceOpen] = useState(false);
  const [selectedDeviceId, setSelectedDeviceId] = useState(null);

  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('trustweigh_user');
    return saved ? JSON.parse(saved) : null;
  });

  const handleLoginSuccess = (userData) => {
    setCurrentUser(userData);
    localStorage.setItem('trustweigh_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('trustweigh_user');
  };

  const refreshAll = useCallback(async () => {
    const [apiDevices, apiAlerts, apiEvents, apiSettings] = await Promise.all([
      fetchDevices(),
      fetchAlerts(),
      fetchEvents(),
      fetchSettings().catch(() => null)
    ]);
    if (apiDevices) setDevices(apiDevices);
    if (apiAlerts) setAlerts(apiAlerts);
    if (apiEvents) setEvents(apiEvents);
    if (apiSettings) setSettings(apiSettings);
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleRegisterDevice = async (formData) => {
    try {
      await registerDeviceApi(formData);
      await refreshAll();
    } catch (err) {
      alert(err.message || 'Failed to register device');
    }
  };

  const handleToggleBlock = async (deviceId) => {
    await toggleBlockApi(deviceId);
    await refreshAll();
  };

  const handleSimulateTamper = async (deviceId = 'DEV-004') => {
    await simulateTamperApi(deviceId);
    await refreshAll();
    setActiveTab('alerts');
  };

  const handleAcknowledgeAlert = async (alertId) => {
    await acknowledgeAlertApi(alertId);
    await refreshAll();
  };

  const selectedDevice = devices.find(d => d.device_id === selectedDeviceId) || null;
  const unacknowledgedCount = alerts.filter(a => !a.acknowledged).length;

  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#080C14] text-slate-100 font-sans">
      <Header
        currentUser={currentUser}
        onLogout={handleLogout}
        onSimulateTamper={() => handleSimulateTamper('DEV-004')}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onOpenAddDevice={() => setIsAddDeviceOpen(true)}
          activeAlertCount={unacknowledgedCount}
        />

        <main className="flex-1 p-6 overflow-y-auto w-full space-y-6">
          {activeTab === 'dashboard' && (
            <>
              <SummaryCards devices={devices} alerts={alerts} />

              <DeviceTable
                devices={devices}
                onViewDevice={(dev) => setSelectedDeviceId(dev.device_id)}
                onToggleBlock={handleToggleBlock}
                onSimulateTamper={handleSimulateTamper}
              />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <TamperDetectionView
                  devices={devices}
                  alerts={alerts}
                  onToggleBlock={handleToggleBlock}
                />
                <SystemStatusView />
              </div>
            </>
          )}

          {activeTab === 'devices' && (
            <DeviceTable
              devices={devices}
              onViewDevice={(dev) => setSelectedDeviceId(dev.device_id)}
              onToggleBlock={handleToggleBlock}
              onSimulateTamper={handleSimulateTamper}
            />
          )}

          {activeTab === 'trust' && (
            <TrustEvaluationView devices={devices} settings={settings} />
          )}

          {activeTab === 'alerts' && (
            <TamperAlertsView
              alerts={alerts}
              onAcknowledge={handleAcknowledgeAlert}
            />
          )}

          {activeTab === 'events' && (
            <EventHistoryView
              events={events}
              devices={devices}
            />
          )}

          {activeTab === 'workflow' && (
            <WorkflowDiagram />
          )}

          {activeTab === 'settings' && (
            <SettingsView onSettingsSaved={refreshAll} />
          )}
        </main>
      </div>

      <AddDeviceModal
        isOpen={isAddDeviceOpen}
        onClose={() => setIsAddDeviceOpen(false)}
        onRegister={handleRegisterDevice}
      />

      <DeviceDetailModal
        device={selectedDevice}
        onClose={() => setSelectedDeviceId(null)}
        onToggleBlock={handleToggleBlock}
        onSimulateTamper={handleSimulateTamper}
        onRefresh={refreshAll}
      />
    </div>
  );
}
