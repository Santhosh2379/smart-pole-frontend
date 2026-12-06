import { useCallback, useEffect, useRef, useState } from 'react';
import { SOCKET_EVENTS } from '../config/api';
import { POLLING_INTERVALS } from '../config/constants';
import { apiService } from '../services/api';
import { connectSocket } from '../services/socket';

/**
 * Manages live active emergencies, persistent station stats, Socket.IO real-time updates
 * with automatic 5-second polling fallback, and new-emergency alert detection.
 */
export function useEmergencies({ isAuthenticated, token, onNewEmergency, onSessionRevoked }) {
  const [activeEmergencies, setActiveEmergencies] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    resolved: 0,
    connectedDevices: 0,
    totalDevices: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);

  const knownActiveIdsRef = useRef(new Set());
  const initialLoadedRef = useRef(false);
  const onNewEmergencyRef = useRef(onNewEmergency);
  const onSessionRevokedRef = useRef(onSessionRevoked);

  useEffect(() => {
    onNewEmergencyRef.current = onNewEmergency;
    onSessionRevokedRef.current = onSessionRevoked;
  }, [onNewEmergency, onSessionRevoked]);

  const fetchLive = useCallback(async ({ silent = false } = {}) => {
    if (!isAuthenticated) return;
    if (!silent) setLoading(true);
    try {
      const [emergenciesRes, statsRes] = await Promise.all([
        apiService.getEmergencies({ status: 'active', sort: 'newest' }),
        apiService.getStats(),
      ]);

      const rawList = Array.isArray(emergenciesRes)
        ? emergenciesRes
        : emergenciesRes?.items || [];

      const activeOnly = rawList
        .filter((item) => item.status === 'active')
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      // Detect newly arrived emergencies after the initial baseline load
      if (initialLoadedRef.current) {
        const brandNew = activeOnly.filter(
          (item) => !knownActiveIdsRef.current.has(item.id)
        );
        if (brandNew.length > 0 && typeof onNewEmergencyRef.current === 'function') {
          onNewEmergencyRef.current(brandNew[0]);
        }
      }

      knownActiveIdsRef.current = new Set(activeOnly.map((e) => e.id));
      initialLoadedRef.current = true;

      setActiveEmergencies(activeOnly);
      if (statsRes) {
        setStats((prev) => ({ ...prev, ...statsRes }));
      }
      setError('');
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to fetch live emergency data.'
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Socket.IO connection + event bindings
  useEffect(() => {
    if (!isAuthenticated || !token) return undefined;
    const socket = connectSocket(token);
    if (!socket) {
      return undefined;
    }

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);

    const handleNewEmergency = (emergency) => {
      if (!emergency?.id) return;
      setActiveEmergencies((prev) => {
        if (prev.some((item) => item.id === emergency.id)) return prev;
        const next = [emergency, ...prev].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
        knownActiveIdsRef.current = new Set(next.map((e) => e.id));
        return next;
      });
      setStats((prev) => ({
        ...prev,
        active: prev.active + 1,
        total: prev.total + 1,
      }));
      if (typeof onNewEmergencyRef.current === 'function') {
        onNewEmergencyRef.current(emergency);
      }
    };

    const handleRemoved = ({ id } = {}) => {
      if (!id) return;
      setActiveEmergencies((prev) => prev.filter((item) => item.id !== id));
      knownActiveIdsRef.current.delete(id);
    };

    const handleStatsUpdate = (nextStats) => {
      if (nextStats) {
        setStats((prev) => ({ ...prev, ...nextStats }));
      }
    };

    const handleRevoked = (payload) => {
      if (typeof onSessionRevokedRef.current === 'function') {
        onSessionRevokedRef.current(
          payload?.message || 'Session ended by server.'
        );
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleDisconnect);
    socket.on(SOCKET_EVENTS.NEW_EMERGENCY, handleNewEmergency);
    socket.on(SOCKET_EVENTS.EMERGENCY_RESOLVED, handleRemoved);
    socket.on(SOCKET_EVENTS.EMERGENCY_DELETED, handleRemoved);
    socket.on(SOCKET_EVENTS.STATS_UPDATE, handleStatsUpdate);
    socket.on(SOCKET_EVENTS.SESSION_REVOKED, handleRevoked);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleDisconnect);
      socket.off(SOCKET_EVENTS.NEW_EMERGENCY, handleNewEmergency);
      socket.off(SOCKET_EVENTS.EMERGENCY_RESOLVED, handleRemoved);
      socket.off(SOCKET_EVENTS.EMERGENCY_DELETED, handleRemoved);
      socket.off(SOCKET_EVENTS.STATS_UPDATE, handleStatsUpdate);
      socket.off(SOCKET_EVENTS.SESSION_REVOKED, handleRevoked);
    };
  }, [isAuthenticated, token]);

  // Initial fetch + 5-second polling fallback when Socket.IO is disconnected
  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const initTimer = setTimeout(() => {
      fetchLive({ silent: true });
    }, 0);

    if (socketConnected) {
      return () => clearTimeout(initTimer);
    }

    const pollTimer = setInterval(() => {
      fetchLive({ silent: true });
    }, POLLING_INTERVALS.EMERGENCIES_MS);

    return () => {
      clearTimeout(initTimer);
      clearInterval(pollTimer);
    };
  }, [isAuthenticated, socketConnected, fetchLive]);

  const resolveEmergency = useCallback(async (id) => {
    const res = await apiService.resolveEmergency(id);
    setActiveEmergencies((prev) => prev.filter((item) => item.id !== id));
    knownActiveIdsRef.current.delete(id);

    if (res?.stats) {
      setStats((prev) => ({ ...prev, ...res.stats }));
    } else {
      setStats((prev) => {
        const nextActive = Math.max(0, prev.active - 1);
        const nextResolved = prev.resolved + 1;
        return {
          ...prev,
          active: nextActive,
          resolved: nextResolved,
          total: nextActive + nextResolved,
        };
      });
    }
    return res;
  }, []);

  return {
    activeEmergencies,
    stats,
    loading,
    error,
    socketConnected,
    refreshLive: () => fetchLive({ silent: false }),
    resolveEmergency,
  };
}
