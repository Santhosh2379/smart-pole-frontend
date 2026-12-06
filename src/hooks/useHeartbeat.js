import { useEffect } from 'react';
import { POLLING_INTERVALS } from '../config/constants';
import { apiService } from '../services/api';

/**
 * Keeps the single-station session lock alive by sending a heartbeat every 15s.
 * Global Axios 401/409 interceptors handle expired or hijacked sessions automatically.
 */
export function useHeartbeat(isAuthenticated) {
  useEffect(() => {
    if (!isAuthenticated) return undefined;

    let cancelled = false;
    const sendBeat = async () => {
      if (cancelled) return;
      try {
        await apiService.heartbeat();
      } catch {
        // Network errors are surfaced by health checks; 401/409 handled by interceptor
      }
    };

    sendBeat();
    const timer = setInterval(sendBeat, POLLING_INTERVALS.HEARTBEAT_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [isAuthenticated]);
}
