import { useCallback, useEffect, useState } from 'react';
import { THRESHOLDS } from '../config/constants';

/**
 * Manages the 30-second (or login-configured alertDurationSeconds) active alert window.
 * Supports:
 *  - Starting/restarting the full countdown when a new emergency arrives
 *  - Resuming with remaining seconds on page refresh if createdAt is still within durationMs
 *  - Auto-stopping at 0 or early stop on Resolve / Socket resolved/deleted events
 */
export function useAlertTimer(durationSeconds = THRESHOLDS.DEFAULT_ALERT_DURATION_SECONDS) {
  const safeDurationSec =
    Number(durationSeconds) > 0
      ? Number(durationSeconds)
      : THRESHOLDS.DEFAULT_ALERT_DURATION_SECONDS;
  const durationMs = safeDurationSec * 1000;

  const [alertSession, setAlertSession] = useState(null); // { emergency, expiresAtMs }
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const triggerAlert = useCallback(
    (emergency) => {
      if (!emergency?.id) return;
      const expiresAtMs = Date.now() + durationMs;
      setAlertSession({ emergency, expiresAtMs });
      setRemainingSeconds(safeDurationSec);
    },
    [durationMs, safeDurationSec]
  );

  const resumeAlertFromLatest = useCallback(
    (emergency) => {
      if (!emergency?.id || emergency.status !== 'active') return;
      const createdAtMs = Date.parse(emergency.createdAt);
      if (!Number.isFinite(createdAtMs)) return;

      const elapsedMs = Date.now() - createdAtMs;
      if (elapsedMs < 0 || elapsedMs >= durationMs) return;

      const expiresAtMs = createdAtMs + durationMs;
      const remaining = Math.max(1, Math.ceil((expiresAtMs - Date.now()) / 1000));
      setAlertSession((prev) => {
        if (prev?.emergency?.id === emergency.id && prev.expiresAtMs > Date.now()) {
          return prev;
        }
        return { emergency, expiresAtMs };
      });
      setRemainingSeconds(remaining);
    },
    [durationMs]
  );

  const stopAlert = useCallback((emergencyId) => {
    setAlertSession((prev) => {
      if (!prev) return null;
      if (emergencyId && prev.emergency?.id !== emergencyId) return prev;
      return null;
    });
    setRemainingSeconds((prev) => (prev > 0 ? 0 : prev));
  }, []);

  useEffect(() => {
    if (!alertSession) return undefined;

    const tick = () => {
      const diffMs = alertSession.expiresAtMs - Date.now();
      if (diffMs <= 0) {
        setAlertSession(null);
        setRemainingSeconds(0);
        return false;
      }
      setRemainingSeconds(Math.ceil(diffMs / 1000));
      return true;
    };

    const timer = setInterval(() => {
      const active = tick();
      if (!active) clearInterval(timer);
    }, 250);

    return () => clearInterval(timer);
  }, [alertSession]);

  return {
    alertEmergency: alertSession?.emergency || null,
    isAlerting: Boolean(alertSession && remainingSeconds > 0),
    remainingSeconds,
    alertDurationSeconds: safeDurationSec,
    triggerAlert,
    resumeAlertFromLatest,
    stopAlert,
  };
}
