import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { POLLING_INTERVALS, THRESHOLDS } from '../config/constants';
import { apiService } from '../services/api';
import { HealthContext } from './healthContextValue';

/**
 * Monitors backend availability from app boot via GET /api/health.
 * Keeps status as "connecting" ("Connecting to server...") for up to 60 seconds
 * while Render wakes from cold start before ever reporting "offline".
 */
export function HealthProvider({ children }) {
  const [backendStatus, setBackendStatus] = useState('connecting'); // 'connecting' | 'online' | 'slow' | 'offline'
  const [backendLatency, setBackendLatency] = useState(null);
  const bootTimeRef = useRef(null);
  const hasConnectedOnceRef = useRef(false);

  const checkHealth = useCallback(async () => {
    if (bootTimeRef.current === null) {
      bootTimeRef.current = Date.now();
    }
    try {
      const res = await apiService.checkHealth();
      hasConnectedOnceRef.current = true;
      setBackendLatency(res.latencyMs ?? null);
      setBackendStatus(
        res.latencyMs > THRESHOLDS.BACKEND_SLOW_MS ? 'slow' : 'online'
      );
    } catch {
      setBackendLatency(null);
      const elapsedSinceBoot = Date.now() - bootTimeRef.current;
      if (
        !hasConnectedOnceRef.current &&
        elapsedSinceBoot < THRESHOLDS.COLD_START_GRACE_MS
      ) {
        setBackendStatus('connecting');
      } else {
        setBackendStatus('offline');
      }
    }
  }, []);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      checkHealth();
    }, 0);

    const intervalMs =
      backendStatus === 'connecting'
        ? POLLING_INTERVALS.HEALTH_WARMUP_RETRY_MS
        : POLLING_INTERVALS.HEALTH_CHECK_MS;

    const timer = setInterval(checkHealth, intervalMs);
    return () => {
      clearTimeout(initTimer);
      clearInterval(timer);
    };
  }, [backendStatus, checkHealth]);

  const value = useMemo(
    () => ({
      backendStatus,
      backendLatency,
      checkHealth,
    }),
    [backendStatus, backendLatency, checkHealth]
  );

  return (
    <HealthContext.Provider value={value}>{children}</HealthContext.Provider>
  );
}
