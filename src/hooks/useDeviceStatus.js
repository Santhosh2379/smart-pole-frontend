import { useCallback, useEffect, useState } from 'react';
import { POLLING_INTERVALS } from '../config/constants';
import { apiService } from '../services/api';
import { useServerHealth } from './useServerHealth';

/**
 * Fetches station hardware nodes from GET /api/devices.
 * Polls every 5 seconds while Socket.IO is disconnected/connecting, or every 10s steady-state.
 * Device online/offline status comes directly from the backend payload.
 */
export function useDeviceStatus(isAuthenticated, socketConnected = false) {
  const [devices, setDevices] = useState([]);
  const [devicesLoading, setDevicesLoading] = useState(true);
  const { backendStatus, backendLatency, checkHealth } = useServerHealth();

  const fetchDevices = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const list = await apiService.getDevices();
      setDevices(Array.isArray(list) ? list : []);
    } catch {
      // Keep last known list if request temporarily fails
    } finally {
      setDevicesLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const initTimer = setTimeout(() => {
      fetchDevices();
    }, 0);

    const pollMs = socketConnected
      ? POLLING_INTERVALS.DEVICES_MS
      : POLLING_INTERVALS.EMERGENCIES_MS;

    const devicesTimer = setInterval(fetchDevices, pollMs);

    return () => {
      clearTimeout(initTimer);
      clearInterval(devicesTimer);
    };
  }, [isAuthenticated, socketConnected, fetchDevices]);

  return {
    devices,
    devicesLoading,
    backendStatus,
    backendLatency,
    refreshDevices: fetchDevices,
    checkHealth,
  };
}
