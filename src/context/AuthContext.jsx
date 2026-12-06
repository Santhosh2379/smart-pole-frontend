import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { STORAGE_KEYS, THRESHOLDS } from '../config/constants';
import {
  apiService,
  registerSessionExpiredHandler,
  sendSessionReleaseBeacon,
} from '../services/api';
import { disconnectSocket } from '../services/socket';
import { AuthContext } from './authContextValue';

function readStoredStation() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STATION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readStoredAlertDuration() {
  const raw = Number(localStorage.getItem(STORAGE_KEYS.ALERT_DURATION));
  return Number.isFinite(raw) && raw > 0
    ? raw
    : THRESHOLDS.DEFAULT_ALERT_DURATION_SECONDS;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEYS.TOKEN));
  const [station, setStation] = useState(() => readStoredStation());
  const [alertDurationSeconds, setAlertDurationSeconds] = useState(() =>
    readStoredAlertDuration()
  );
  const [sessionNotice, setSessionNotice] = useState(() =>
    sessionStorage.getItem(STORAGE_KEYS.SESSION_NOTICE) || ''
  );

  const beaconSentRef = useRef(false);

  const clearAuthStorage = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.STATION);
    localStorage.removeItem(STORAGE_KEYS.ALERT_DURATION);
    setToken(null);
    setStation(null);
    setAlertDurationSeconds(THRESHOLDS.DEFAULT_ALERT_DURATION_SECONDS);
    disconnectSocket();
  }, []);

  const handleForcedLogout = useCallback(
    (reason) => {
      const message =
        reason || 'Your session is no longer active. Please log in again.';
      sessionStorage.setItem(STORAGE_KEYS.SESSION_NOTICE, message);
      setSessionNotice(message);
      clearAuthStorage();
    },
    [clearAuthStorage]
  );

  useEffect(() => {
    registerSessionExpiredHandler(handleForcedLogout);
    return () => registerSessionExpiredHandler(null);
  }, [handleForcedLogout]);

  // Release session lock via navigator.sendBeacon on pagehide / beforeunload
  useEffect(() => {
    if (!token) return undefined;

    beaconSentRef.current = false;

    const releaseOnce = () => {
      if (beaconSentRef.current) return;
      beaconSentRef.current = true;
      sendSessionReleaseBeacon();
    };

    const resetBeaconFlag = () => {
      beaconSentRef.current = false;
    };

    window.addEventListener('pagehide', releaseOnce);
    window.addEventListener('beforeunload', releaseOnce);
    window.addEventListener('pageshow', resetBeaconFlag);

    return () => {
      window.removeEventListener('pagehide', releaseOnce);
      window.removeEventListener('beforeunload', releaseOnce);
      window.removeEventListener('pageshow', resetBeaconFlag);
    };
  }, [token]);

  const login = useCallback(async ({ stationId, password }) => {
    const data = await apiService.login({ stationId, password });
    const nextToken = data.token;
    const nextStation = data.station || { stationId };
    const nextDuration =
      Number(data.alertDurationSeconds) > 0
        ? Number(data.alertDurationSeconds)
        : THRESHOLDS.DEFAULT_ALERT_DURATION_SECONDS;

    localStorage.setItem(STORAGE_KEYS.TOKEN, nextToken);
    localStorage.setItem(STORAGE_KEYS.STATION, JSON.stringify(nextStation));
    localStorage.setItem(STORAGE_KEYS.ALERT_DURATION, String(nextDuration));
    sessionStorage.removeItem(STORAGE_KEYS.SESSION_NOTICE);

    setToken(nextToken);
    setStation(nextStation);
    setAlertDurationSeconds(nextDuration);
    setSessionNotice('');
    return nextStation;
  }, []);

  const logout = useCallback(async () => {
    await apiService.logout();
    sessionStorage.removeItem(STORAGE_KEYS.SESSION_NOTICE);
    setSessionNotice('');
    clearAuthStorage();
  }, [clearAuthStorage]);

  const clearSessionNotice = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEYS.SESSION_NOTICE);
    setSessionNotice('');
  }, []);

  const value = useMemo(
    () => ({
      token,
      station,
      alertDurationSeconds,
      isAuthenticated: Boolean(token),
      sessionNotice,
      login,
      logout,
      forceLogout: handleForcedLogout,
      clearSessionNotice,
    }),
    [
      token,
      station,
      alertDurationSeconds,
      sessionNotice,
      login,
      logout,
      handleForcedLogout,
      clearSessionNotice,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
