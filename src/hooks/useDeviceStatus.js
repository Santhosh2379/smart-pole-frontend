import { useCallback, useEffect, useMemo, useState } from 'react';
import { SOCKET_EVENTS } from '../config/api';
import { POLLING_INTERVALS, THRESHOLDS } from '../config/constants';
import { apiService } from '../services/api';
import { getSocket } from '../services/socket';
import { getSecondsSince } from '../utils/timeAgo';

/**
 * Tracks backend health (Online / Slow / Offline via 10s ping)
 * and IoT pole/buzzer device connectivity (Online if heartbeat within 30s).
 */
export function useDeviceStatus(isAuthenticated) {
  const [devices, setDevices] = useState([]);
  const [devicesLoading, setDevicesLoading] = useState(true);
  const [backendStatus, setBackendStatus] = useState('online'); // 'online' | 'slow' | 'offline'
  const [backendLatency, setBackendLatency] = useState(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const checkHealth = useCallback(async () => {
    try {
      const res = await apiService.checkHealth();
      setBackendLatency(res.latencyMs ?? null);
      setBackendStatus(
        res.latencyMs > THRESHOLDS.BACKEND_SLOW_MS ? 'slow' : 'online'
      );
    } catch {
      setBackendLatency(null);
      setBackendStatus('offline');
    }
  }, []);

  const fetchDevices = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const list = await apiService.getDevices();
      setDevices(Array.isArray(list) ? list : []);
    } catch {
      // Preserve last known device list while backend is unreachable
    } finally {
      setDevicesLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const initTimer = setTimeout(() => {
      checkHealth();
      fetchDevices();
    }, 0);

    const healthTimer = setInterval(checkHealth, POLLING_INTERVALS.HEALTH_CHECK_MS);
    const devicesTimer = setInterval(fetchDevices, POLLING_INTERVALS.DEVICES_MS);
    const tickTimer = setInterval(() => setNowTick(Date.now()), 5000);

    return () => {
      clearTimeout(initTimer);
      clearInterval(healthTimer);
      clearInterval(devicesTimer);
      clearInterval(tickTimer);
    };
  }, [isAuthenticated, checkHealth, fetchDevices]);

  // Listen to real-time device heartbeat updates via Socket.IO when available
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const socket = getSocket();
    if (!socket) return undefined;

    const handleDeviceUpdate = (updatedDevice) => {
      if (!updatedDevice?.id) return;
      setDevices((prev) => {
        const idx = prev.findIndex((d) => d.id === updatedDevice.id);
        if (idx === -1) return [...prev, updatedDevice];
        const next = [...prev];
        next[idx] = { ...next[idx], ...updatedDevice };
        return next;
      });
    };

    socket.on(SOCKET_EVENTS.DEVICE_UPDATE, handleDeviceUpdate);
    return () => socket.off(SOCKET_EVENTS.DEVICE_UPDATE, handleDeviceUpdate);
  }, [isAuthenticated]);

  const enrichedDevices = useMemo(() => {
    return devices.map((device) => {
      const secondsSince = getSecondsSince(device.lastSeen, nowTick);
      const isOnline = secondsSince <= THRESHOLDS.DEVICE_ONLINE_SECONDS;
      return {
        ...device,
        isOnline,
        computedStatus: isOnline ? 'online' : 'offline',
      };
    });
  }, [devices, nowTick]);

  const deviceSummary = useMemo(() => {
    const onlineCount = enrichedDevices.filter((d) => d.isOnline).length;
    return {
      onlineCount,
      totalCount: enrichedDevices.length,
    };
  }, [enrichedDevices]);

  return {
    devices: enrichedDevices,
    devicesLoading,
    deviceSummary,
    backendStatus,
    backendLatency,
    refreshDevices: fetchDevices,
    checkHealth,
  };
}
