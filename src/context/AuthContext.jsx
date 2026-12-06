import { useCallback, useEffect, useMemo, useState } from 'react';
import { STORAGE_KEYS } from '../config/constants';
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

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEYS.TOKEN));
  const [station, setStation] = useState(() => readStoredStation());
  const [sessionNotice, setSessionNotice] = useState(() =>
    sessionStorage.getItem(STORAGE_KEYS.SESSION_NOTICE) || ''
  );

  const clearAuthStorage = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.STATION);
    setToken(null);
    setStation(null);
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

  // Release session lock via navigator.sendBeacon on tab/window close
  useEffect(() => {
    if (!token) return undefined;
    const handleBeforeUnload = () => {
      sendSessionReleaseBeacon();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [token]);

  const login = useCallback(async ({ stationId, password }) => {
    const data = await apiService.login({ stationId, password });
    const nextToken = data.token;
    const nextStation = data.station || {
      stationId,
      stationName: data.stationName || `Station ${stationId}`,
    };

    localStorage.setItem(STORAGE_KEYS.TOKEN, nextToken);
    localStorage.setItem(STORAGE_KEYS.STATION, JSON.stringify(nextStation));
    sessionStorage.removeItem(STORAGE_KEYS.SESSION_NOTICE);

    setToken(nextToken);
    setStation(nextStation);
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
      isAuthenticated: Boolean(token),
      sessionNotice,
      login,
      logout,
      forceLogout: handleForcedLogout,
      clearSessionNotice,
    }),
    [token, station, sessionNotice, login, logout, handleForcedLogout, clearSessionNotice]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
