/**
 * Realistic Mock Backend Service (activated when VITE_USE_MOCK=true).
 * Allows full UI preview and testing of all workflows:
 *  - Single-session login lock (409), wrong credentials (401), server unreachable
 *  - Live emergency arrival, alert banner/sound, resolve & permanent delete
 *  - Persistent stats counter (total = active + resolved; deleting history preserves totals)
 *  - Device online/offline detection via 30s heartbeat threshold
 */

import { THRESHOLDS } from '../config/constants';

function buildCameraSnapshotSvg({ poleId, locationName, timeLabel, accent = '#3B82F6', sceneType = 'junction' }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#05080F"/>
        <stop offset="55%" stop-color="#0F172A"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
      <radialGradient id="lamp" cx="50%" cy="22%" r="45%">
        <stop offset="0%" stop-color="#93C5FD" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#0F172A" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="500" fill="url(#sky)"/>
    <rect width="800" height="500" fill="url(#lamp)"/>
    <!-- Urban skyline silhouette -->
    <path d="M0 280 L65 280 L65 180 L130 180 L130 250 L205 250 L205 140 L295 140 L295 270 L390 270 L390 190 L470 190 L470 255 L560 255 L560 155 L650 155 L650 265 L735 265 L735 205 L800 205 L800 500 L0 500 Z" fill="#0B1220"/>
    <!-- Street & crosswalk -->
    <polygon points="0,500 240,295 560,295 800,500" fill="#131B2E"/>
    <line x1="400" y1="295" x2="400" y2="500" stroke="#F59E0B" stroke-width="4" stroke-dasharray="18 14" opacity="0.7"/>
    <rect x="265" y="345" width="38" height="10" fill="#CBD5E1" opacity="0.5"/>
    <rect x="325" y="345" width="38" height="10" fill="#CBD5E1" opacity="0.5"/>
    <rect x="438" y="345" width="38" height="10" fill="#CBD5E1" opacity="0.5"/>
    <rect x="498" y="345" width="38" height="10" fill="#CBD5E1" opacity="0.5"/>
    <!-- Smart Pole spotlight & silhouette -->
    <circle cx="400" cy="120" r="18" fill="${accent}" opacity="0.28"/>
    <circle cx="400" cy="120" r="6" fill="#FFFFFF" opacity="0.85"/>
    <!-- Detection bounding box overlay -->
    <rect x="330" y="310" width="135" height="135" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="8 5"/>
    <rect x="330" y="286" width="142" height="22" fill="${accent}" opacity="0.85"/>
    <text x="338" y="301" fill="#FFFFFF" font-family="monospace" font-size="12" font-weight="bold">ALERT SUBJECT • ${sceneType.toUpperCase()}</text>
    <!-- CCTV HUD Header -->
    <rect x="18" y="18" width="764" height="38" rx="6" fill="#05080F" fill-opacity="0.75" stroke="#2A3550"/>
    <circle cx="38" cy="37" r="6" fill="#EF4444"/>
    <text x="54" y="42" fill="#FFFFFF" font-family="monospace" font-size="14" font-weight="bold">CAM-ESP32 • ${poleId} • ${locationName}</text>
    <text x="765" y="42" text-anchor="end" fill="#CBD5E1" font-family="monospace" font-size="13">${timeLabel}</text>
    <!-- Scanlines -->
    <line x1="0" y1="100" x2="800" y2="100" stroke="#3B82F6" stroke-opacity="0.06" stroke-width="1"/>
    <line x1="0" y1="200" x2="800" y2="200" stroke="#3B82F6" stroke-opacity="0.06" stroke-width="1"/>
    <line x1="0" y1="300" x2="800" y2="300" stroke="#3B82F6" stroke-opacity="0.06" stroke-width="1"/>
    <line x1="0" y1="400" x2="800" y2="400" stroke="#3B82F6" stroke-opacity="0.06" stroke-width="1"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const now = Date.now();
const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString();
const secsAgo = (s) => new Date(now - s * 1000).toISOString();
const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();

const mockState = {
  resolvedCounter: 42,
  sessionActive: false,
  simulateBackendDown: false,
  simulateSlowBackend: false,
  emergencies: [
    {
      id: 'EMG-2026-0849',
      poleId: 'POLE-CEN-04',
      poleName: 'Civic Plaza North Gate',
      location: {
        address: '410 Civic Center Blvd, Central District',
        lat: 28.6139,
        lng: 77.209,
      },
      imageUrl: buildCameraSnapshotSvg({
        poleId: 'POLE-CEN-04',
        locationName: 'Civic Plaza North Gate',
        timeLabel: 'LIVE CAPTURE',
        accent: '#EF4444',
        sceneType: 'panic-press',
      }),
      status: 'active',
      createdAt: secsAgo(42),
    },
    {
      id: 'EMG-2026-0848',
      poleId: 'POLE-CEN-02',
      poleName: 'Metro Interchange Exit B',
      location: {
        address: '118 Station Road, Gate 2 Crossing',
        lat: 28.6215,
        lng: 77.2165,
      },
      imageUrl: buildCameraSnapshotSvg({
        poleId: 'POLE-CEN-02',
        locationName: 'Metro Interchange Exit B',
        timeLabel: 'PRIORITY 2',
        accent: '#F59E0B',
        sceneType: 'pedestrian-zone',
      }),
      status: 'active',
      createdAt: minsAgo(6),
    },
    {
      id: 'EMG-2026-0847',
      poleId: 'POLE-CEN-01',
      poleName: 'Main Market Square',
      location: {
        address: '22 Heritage Avenue, Sector 4',
        lat: 28.6102,
        lng: 77.2041,
      },
      imageUrl: buildCameraSnapshotSvg({
        poleId: 'POLE-CEN-01',
        locationName: 'Main Market Square',
        timeLabel: 'ARCHIVED',
        accent: '#3B82F6',
        sceneType: 'market-lane',
      }),
      status: 'resolved',
      createdAt: hoursAgo(2),
    },
    {
      id: 'EMG-2026-0846',
      poleId: 'POLE-CEN-05',
      poleName: 'University Footbridge',
      location: {
        address: '89 Academic Ring Road, South Campus',
        lat: 28.6075,
        lng: 77.2194,
      },
      imageUrl: buildCameraSnapshotSvg({
        poleId: 'POLE-CEN-05',
        locationName: 'University Footbridge',
        timeLabel: 'ARCHIVED',
        accent: '#3B82F6',
        sceneType: 'footbridge',
      }),
      status: 'resolved',
      createdAt: hoursAgo(5),
    },
    {
      id: 'EMG-2026-0845',
      poleId: 'POLE-CEN-03',
      poleName: 'Central Park West Trail',
      location: {
        address: '14 Park Perimeter Lane',
        lat: 28.6178,
        lng: 77.1995,
      },
      imageUrl: buildCameraSnapshotSvg({
        poleId: 'POLE-CEN-03',
        locationName: 'Central Park West Trail',
        timeLabel: 'ARCHIVED',
        accent: '#22C55E',
        sceneType: 'park-walkway',
      }),
      status: 'resolved',
      createdAt: hoursAgo(11),
    },
    {
      id: 'EMG-2026-0844',
      poleId: 'POLE-CEN-02',
      poleName: 'Metro Interchange Exit B',
      location: {
        address: '118 Station Road, Gate 2 Crossing',
        lat: 28.6215,
        lng: 77.2165,
      },
      imageUrl: buildCameraSnapshotSvg({
        poleId: 'POLE-CEN-02',
        locationName: 'Metro Interchange Exit B',
        timeLabel: 'ARCHIVED',
        accent: '#3B82F6',
        sceneType: 'transit-gate',
      }),
      status: 'resolved',
      createdAt: hoursAgo(26),
    },
    {
      id: 'EMG-2026-0843',
      poleId: 'POLE-CEN-04',
      poleName: 'Civic Plaza North Gate',
      location: {
        address: '410 Civic Center Blvd, Central District',
        lat: 28.6139,
        lng: 77.209,
      },
      imageUrl: buildCameraSnapshotSvg({
        poleId: 'POLE-CEN-04',
        locationName: 'Civic Plaza North Gate',
        timeLabel: 'ARCHIVED',
        accent: '#3B82F6',
        sceneType: 'plaza-south',
      }),
      status: 'resolved',
      createdAt: hoursAgo(38),
    },
    {
      id: 'EMG-2026-0842',
      poleId: 'POLE-CEN-01',
      poleName: 'Main Market Square',
      location: {
        address: '22 Heritage Avenue, Sector 4',
        lat: 28.6102,
        lng: 77.2041,
      },
      imageUrl: buildCameraSnapshotSvg({
        poleId: 'POLE-CEN-01',
        locationName: 'Main Market Square',
        timeLabel: 'ARCHIVED',
        accent: '#3B82F6',
        sceneType: 'alley-junction',
      }),
      status: 'resolved',
      createdAt: hoursAgo(54),
    },
  ],
  devices: [
    {
      id: 'DEV-POLE-01',
      name: 'POLE-CEN-01 • Main Market Square (ESP32-CAM)',
      poleId: 'POLE-CEN-01',
      type: 'ESP32-CAM Pole',
      lastSeen: secsAgo(4),
    },
    {
      id: 'DEV-POLE-02',
      name: 'POLE-CEN-02 • Metro Interchange Exit B (ESP32-CAM)',
      poleId: 'POLE-CEN-02',
      type: 'ESP32-CAM Pole',
      lastSeen: secsAgo(11),
    },
    {
      id: 'DEV-POLE-03',
      name: 'POLE-CEN-03 • Central Park West Trail (ESP32-CAM)',
      poleId: 'POLE-CEN-03',
      type: 'ESP32-CAM Pole',
      lastSeen: secsAgo(19),
    },
    {
      id: 'DEV-POLE-04',
      name: 'POLE-CEN-04 • Civic Plaza North Gate (ESP32-CAM)',
      poleId: 'POLE-CEN-04',
      type: 'ESP32-CAM Pole',
      lastSeen: secsAgo(2),
    },
    {
      id: 'DEV-POLE-05',
      name: 'POLE-CEN-05 • University Footbridge (ESP32-CAM)',
      poleId: 'POLE-CEN-05',
      type: 'ESP32-CAM Pole',
      lastSeen: minsAgo(4), // Offline (>30s)
    },
    {
      id: 'DEV-BUZZER-01',
      name: 'Station 01 Control Room Buzzer (ESP32)',
      poleId: 'STATION-CTRL',
      type: 'Station Buzzer',
      lastSeen: secsAgo(6),
    },
  ],
};

function computeStats() {
  const active = mockState.emergencies.filter((e) => e.status === 'active').length;
  const resolved = mockState.resolvedCounter;
  const total = active + resolved;
  const nowMs = Date.now();
  const connectedDevices = mockState.devices.filter((d) => {
    const diffSec = (nowMs - new Date(d.lastSeen).getTime()) / 1000;
    return diffSec <= THRESHOLDS.DEVICE_ONLINE_SECONDS;
  }).length;

  return {
    total,
    active,
    resolved,
    connectedDevices,
    totalDevices: mockState.devices.length,
  };
}

function delay(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function assertBackendOnline() {
  if (mockState.simulateBackendDown) {
    const err = new Error('Network Error: Backend service unreachable');
    err.code = 'ERR_NETWORK';
    throw err;
  }
}

export const mockApi = {
  async login({ stationId, password }) {
    await delay(450);
    assertBackendOnline();

    const normalizedId = (stationId || '').trim().toUpperCase();
    if (normalizedId === 'STN-LOCKED') {
      const err = new Error('This station dashboard is already active on another device.');
      err.response = {
        status: 409,
        data: { message: 'This station dashboard is already active on another device.' },
      };
      throw err;
    }

    const validAccounts = {
      'STN-CENTRAL-01': {
        stationId: 'STN-CENTRAL-01',
        stationName: 'Central Precinct — Station 01',
        jurisdiction: 'Central Metropolitan Sector',
        officerInCharge: 'Desk Command Alpha',
      },
      'STN-NORTH-02': {
        stationId: 'STN-NORTH-02',
        stationName: 'North Division — Station 02',
        jurisdiction: 'North Corridor Sector',
        officerInCharge: 'Desk Command Bravo',
      },
    };

    const station = validAccounts[normalizedId];
    if (!station || password !== 'sentinel123') {
      const err = new Error('Invalid Station ID or password.');
      err.response = {
        status: 401,
        data: { message: 'Invalid Station ID or password.' },
      };
      throw err;
    }

    mockState.sessionActive = true;
    return {
      token: `mock-jwt-${normalizedId}-${Date.now()}`,
      station,
    };
  },

  async logout() {
    await delay(120);
    mockState.sessionActive = false;
    return { ok: true };
  },

  async heartbeat() {
    await delay(80);
    assertBackendOnline();
    // Refresh online devices' heartbeats automatically in mock mode unless manually toggled offline
    const nowIso = new Date().toISOString();
    mockState.devices = mockState.devices.map((d) =>
      d.id === 'DEV-POLE-05' && !d._forcedOnline ? d : { ...d, lastSeen: nowIso }
    );
    return { ok: true, timestamp: nowIso };
  },

  async health() {
    if (mockState.simulateSlowBackend) {
      await delay(2200);
    } else {
      await delay(90);
    }
    assertBackendOnline();
    return { status: 'ok', timestamp: new Date().toISOString() };
  },

  async getStats() {
    await delay(150);
    assertBackendOnline();
    return computeStats();
  },

  async getDevices() {
    await delay(160);
    assertBackendOnline();
    return mockState.devices.map((d) => {
      const diffSec = (Date.now() - new Date(d.lastSeen).getTime()) / 1000;
      return {
        ...d,
        status: diffSec <= THRESHOLDS.DEVICE_ONLINE_SECONDS ? 'online' : 'offline',
      };
    });
  },

  async getEmergencies(params = {}) {
    await delay(200);
    assertBackendOnline();
    let list = [...mockState.emergencies];

    if (params.status && params.status !== 'all') {
      list = list.filter((item) => item.status === params.status);
    }

    if (params.search) {
      const q = params.search.trim().toLowerCase();
      list = list.filter(
        (item) =>
          item.poleId.toLowerCase().includes(q) ||
          item.poleName.toLowerCase().includes(q) ||
          item.location.address.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q)
      );
    }

    if (params.from) {
      const fromMs = new Date(params.from).getTime();
      if (!Number.isNaN(fromMs)) {
        list = list.filter((item) => new Date(item.createdAt).getTime() >= fromMs);
      }
    }

    if (params.to) {
      const toDate = new Date(params.to);
      toDate.setHours(23, 59, 59, 999);
      const toMs = toDate.getTime();
      if (!Number.isNaN(toMs)) {
        list = list.filter((item) => new Date(item.createdAt).getTime() <= toMs);
      }
    }

    list.sort((a, b) => {
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return params.sort === 'oldest' ? -diff : diff;
    });

    if (params.page && params.limit) {
      const totalItems = list.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / params.limit));
      const page = Math.min(Math.max(1, Number(params.page)), totalPages);
      const start = (page - 1) * params.limit;
      const items = list.slice(start, start + params.limit);
      return {
        items,
        totalItems,
        totalPages,
        page,
      };
    }

    return list;
  },

  async resolveEmergency(id) {
    await delay(280);
    assertBackendOnline();
    const index = mockState.emergencies.findIndex((e) => e.id === id);
    if (index !== -1) {
      mockState.emergencies.splice(index, 1); // Permanently deletes active record as specified
      mockState.resolvedCounter += 1;
    }
    return {
      ok: true,
      deletedId: id,
      stats: computeStats(),
    };
  },

  async deleteEmergency(id) {
    await delay(240);
    assertBackendOnline();
    const index = mockState.emergencies.findIndex((e) => e.id === id);
    if (index !== -1) {
      mockState.emergencies.splice(index, 1);
      // Note: Deleting from History does NOT decrement persistent resolvedCounter
    }
    return {
      ok: true,
      deletedId: id,
      stats: computeStats(),
    };
  },

  // Demo simulation helpers (used only when VITE_USE_MOCK=true)
  triggerDemoEmergency() {
    const seq = 850 + Math.floor(Math.random() * 140);
    const poles = [
      {
        poleId: 'POLE-CEN-03',
        poleName: 'Central Park West Trail',
        address: '14 Park Perimeter Lane',
        lat: 28.6178,
        lng: 77.1995,
      },
      {
        poleId: 'POLE-CEN-01',
        poleName: 'Main Market Square',
        address: '22 Heritage Avenue, Sector 4',
        lat: 28.6102,
        lng: 77.2041,
      },
      {
        poleId: 'POLE-CEN-04',
        poleName: 'Civic Plaza North Gate',
        address: '410 Civic Center Blvd, Central District',
        lat: 28.6139,
        lng: 77.209,
      },
    ];
    const picked = poles[Math.floor(Math.random() * poles.length)];
    const newEmergency = {
      id: `EMG-2026-0${seq}`,
      poleId: picked.poleId,
      poleName: picked.poleName,
      location: {
        address: picked.address,
        lat: picked.lat,
        lng: picked.lng,
      },
      imageUrl: buildCameraSnapshotSvg({
        poleId: picked.poleId,
        locationName: picked.poleName,
        timeLabel: 'NEW PANIC PRESS',
        accent: '#EF4444',
        sceneType: 'live-alert',
      }),
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    mockState.emergencies.unshift(newEmergency);
    return newEmergency;
  },

  toggleDemoBackendDown(forceState) {
    mockState.simulateBackendDown =
      typeof forceState === 'boolean' ? forceState : !mockState.simulateBackendDown;
    return mockState.simulateBackendDown;
  },

  toggleDemoDeviceOffline(deviceId = 'DEV-POLE-03') {
    mockState.devices = mockState.devices.map((d) => {
      if (d.id !== deviceId) return d;
      const isCurrentlyOnline =
        (Date.now() - new Date(d.lastSeen).getTime()) / 1000 <=
        THRESHOLDS.DEVICE_ONLINE_SECONDS;
      return {
        ...d,
        _forcedOnline: !isCurrentlyOnline,
        lastSeen: isCurrentlyOnline ? minsAgo(5) : new Date().toISOString(),
      };
    });
    return mockState.devices;
  },

  getDemoFlags() {
    return {
      backendDown: mockState.simulateBackendDown,
    };
  },
};
