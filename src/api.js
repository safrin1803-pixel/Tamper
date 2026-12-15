// REST API Abstraction Layer for TRUSTWEIGH Dashboard

const API_BASE = '/api';

export async function fetchDevices(status = 'all', search = '') {
  try {
    const query = new URLSearchParams();
    if (status !== 'all') query.append('status', status);
    if (search) query.append('search', search);

    const res = await fetch(`${API_BASE}/devices?${query.toString()}`);
    if (!res.ok) throw new Error('API request failed');
    return await res.json();
  } catch (err) {
    console.warn('Backend API error for devices:', err);
    return null;
  }
}

export async function registerDevice(deviceData) {
  const res = await fetch(`${API_BASE}/devices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(deviceData),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Registration failed');
  return data;
}

export async function fetchDeviceTrust(deviceId) {
  try {
    const res = await fetch(`${API_BASE}/devices/${deviceId}/trust`);
    if (!res.ok) throw new Error('Trust API failed');
    return await res.json();
  } catch (err) {
    return null;
  }
}

export async function fetchDeviceHistory(deviceId) {
  try {
    const res = await fetch(`${API_BASE}/devices/${deviceId}/history`);
    if (!res.ok) throw new Error('History API failed');
    return await res.json();
  } catch (err) {
    return null;
  }
}

export async function requestIdentityChallenge(deviceId) {
  const res = await fetch(`${API_BASE}/devices/${deviceId}/challenge`, { method: 'POST' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to issue challenge');
  return data;
}

export async function hardwareSignChallenge(deviceId, nonce) {
  const res = await fetch(`${API_BASE}/devices/${deviceId}/hardware-sign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nonce }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Hardware sign failed');
  return data;
}

export async function verifyDeviceIdentity(deviceId, payload) {
  const res = await fetch(`${API_BASE}/devices/${deviceId}/verify-identity`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Identity verification failed');
  return data;
}

export async function fetchDeviceTelemetry(deviceId, limit = 15) {
  try {
    const res = await fetch(`${API_BASE}/devices/${deviceId}/telemetry?limit=${limit}`);
    if (!res.ok) throw new Error('Telemetry fetch failed');
    return await res.json();
  } catch (err) {
    return [];
  }
}

export async function ingestDeviceTelemetry(deviceId, payload) {
  const res = await fetch(`${API_BASE}/devices/${deviceId}/telemetry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Telemetry rejected');
  return data;
}

export async function toggleDeviceBlock(deviceId) {
  try {
    const res = await fetch(`${API_BASE}/devices/${deviceId}/block`, { method: 'POST' });
    if (!res.ok) throw new Error('Block API failed');
    return await res.json();
  } catch (err) {
    return null;
  }
}

export async function simulateTamperEvent(deviceId) {
  try {
    const res = await fetch(`${API_BASE}/devices/${deviceId}/simulate-tamper`, { method: 'POST' });
    if (!res.ok) throw new Error('Simulate Tamper API failed');
    return await res.json();
  } catch (err) {
    return null;
  }
}

export async function fetchAlerts(severity = 'all') {
  try {
    const res = await fetch(`${API_BASE}/alerts?severity=${severity}`);
    if (!res.ok) throw new Error('Alerts API failed');
    return await res.json();
  } catch (err) {
    return null;
  }
}

export async function acknowledgeAlertApi(alertId) {
  try {
    const res = await fetch(`${API_BASE}/alerts/${alertId}/acknowledge`, { method: 'POST' });
    if (!res.ok) throw new Error('Acknowledge API failed');
    return await res.json();
  } catch (err) {
    return null;
  }
}

export async function fetchEvents(search = '', severity = 'all') {
  try {
    const query = new URLSearchParams();
    if (search) query.append('search', search);
    if (severity !== 'all') query.append('severity', severity);
    const res = await fetch(`${API_BASE}/events?${query.toString()}`);
    if (!res.ok) throw new Error('Events API failed');
    return await res.json();
  } catch (err) {
    return null;
  }
}

export async function verifyEventLogIntegrity() {
  const res = await fetch(`${API_BASE}/events/verify-integrity`);
  if (!res.ok) throw new Error('Integrity check failed');
  return await res.json();
}

export async function fetchSystemStatus() {
  const res = await fetch(`${API_BASE}/system/status`);
  if (!res.ok) throw new Error('System status check failed');
  return await res.json();
}

export async function fetchSettings() {
  const res = await fetch(`${API_BASE}/settings`);
  if (!res.ok) throw new Error('Failed to fetch settings');
  return await res.json();
}

export async function updateSettingsApi(settings) {
  const res = await fetch(`${API_BASE}/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  if (!res.ok) throw new Error('Failed to update settings');
  return await res.json();
}
