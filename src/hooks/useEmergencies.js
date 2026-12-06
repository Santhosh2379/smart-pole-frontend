import { useCallback, useEffect, useRef, useState } from 'react';
import { SOCKET_EVENTS } from '../config/api';
import { POLLING_INTERVALS } from '../config/constants';
import { apiService } from '../services/api';
import { connectSocket } from '../services/socket';

/**
 * Manages live emergencies & authoritative backend stats via Socket.IO (/dashboard)
 * with a strict 5-second polling fallback (/api/emergencies/latest + /api/stats)
 * whenever Socket.IO is disconnected or connecting.
 */
export function useEmergencies({
  isAuthenticated,
  token,
  onInitialLatest,
  onNewEmergency,
  onEmergencyStopped,
}) {
  const [activeEmergencies, setActiveEmergencies] = useState([]);
  const [latestEmergency, setLatestEmergency] = useState(null);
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
  const onInitialLatestRef = useRef(onInitialLatest);
  const onNewEmergencyRef = useRef(onNewEmergency);
  const onEmergencyStoppedRef = useRef(onEmergencyStopped);

  useEffect(() => {
    onInitialLatestRef.current = onInitialLatest;
    onNewEmergencyRef.current = onNewEmergency;
    onEmergencyStoppedRef.current = onEmergencyStopped;
  }, [onInitialLatest, onNewEmergency, onEmergencyStopped]);

  const fetchStatsOnly = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const statsRes = await apiService.getStats();
      if (statsRes) {
        setStats(statsRes);
      }
    } catch {
      // Handled by main fetch / health monitor
    }
  }, [isAuthenticated]);

  const fetchLive = useCallback(
    async ({ silent = false } = {}) => {
      if (!isAuthenticated) return;
      if (!silent) setLoading(true);
      try {
        const [latestRes, activeRes, statsRes] = await Promise.all([
          apiService.getLatestEmergency(),
          apiService.getEmergencies({ status: 'active', sort: 'newest', limit: 25 }),
          apiService.getStats(),
        ]);

        const rawActive = Array.isArray(activeRes)
          ? activeRes
          : activeRes?.items || [];

        const activeMap = new Map();
        rawActive
          .filter((item) => item?.status === 'active')
          .forEach((item) => activeMap.set(item.id, item));

        if (latestRes && latestRes.status === 'active') {
          activeMap.set(latestRes.id, latestRes);
        }

        const sortedActive = Array.from(activeMap.values()).sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
        const nextIds = new Set(sortedActive.map((e) => e.id));

        if (!initialLoadedRef.current) {
          const initialCandidate =
            latestRes?.status === 'active' ? latestRes : sortedActive[0];
          if (
            initialCandidate &&
            typeof onInitialLatestRef.current === 'function'
          ) {
            onInitialLatestRef.current(initialCandidate);
          }
        } else {
          const brandNew = sortedActive.filter(
            (item) => !knownActiveIdsRef.current.has(item.id)
          );
          if (
            brandNew.length > 0 &&
            typeof onNewEmergencyRef.current === 'function'
          ) {
            onNewEmergencyRef.current(brandNew[0]);
          }

          // Stop alert if an emergency was resolved/deleted while polling
          knownActiveIdsRef.current.forEach((prevId) => {
            if (!nextIds.has(prevId) && typeof onEmergencyStoppedRef.current === 'function') {
              onEmergencyStoppedRef.current(prevId);
            }
          });
        }

        knownActiveIdsRef.current = nextIds;
        initialLoadedRef.current = true;

        setActiveEmergencies(sortedActive);
        setLatestEmergency(latestRes || sortedActive[0] || null);
        if (statsRes) {
          setStats(statsRes);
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
    },
    [isAuthenticated]
  );

  // Socket.IO /dashboard connection + event bindings
  useEffect(() => {
    if (!isAuthenticated || !token) return undefined;
    const socket = connectSocket(token);
    if (!socket) return undefined;

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);

    const handleNewEmergency = (emergency) => {
      if (!emergency?.id) return;
      setLatestEmergency(emergency);
      setActiveEmergencies((prev) => {
        const merged = [
          emergency,
          ...prev.filter((item) => item.id !== emergency.id),
        ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        knownActiveIdsRef.current = new Set(merged.map((e) => e.id));
        return merged;
      });
      if (typeof onNewEmergencyRef.current === 'function') {
        onNewEmergencyRef.current(emergency);
      }
      fetchStatsOnly();
    };

    const handleResolved = (emergency) => {
      const targetId = emergency?.id;
      if (!targetId) return;
      knownActiveIdsRef.current.delete(targetId);
      setActiveEmergencies((prev) => prev.filter((item) => item.id !== targetId));
      setLatestEmergency((prev) => (prev?.id === targetId ? null : prev));
      if (typeof onEmergencyStoppedRef.current === 'function') {
        onEmergencyStoppedRef.current(targetId);
      }
      fetchStatsOnly();
    };

    const handleDeleted = ({ id } = {}) => {
      if (!id) return;
      knownActiveIdsRef.current.delete(id);
      setActiveEmergencies((prev) => prev.filter((item) => item.id !== id));
      setLatestEmergency((prev) => (prev?.id === id ? null : prev));
      if (typeof onEmergencyStoppedRef.current === 'function') {
        onEmergencyStoppedRef.current(id);
      }
      fetchStatsOnly();
    };

    const handleStatsUpdate = (nextStats) => {
      if (nextStats) {
        setStats(nextStats);
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleDisconnect);
    socket.on(SOCKET_EVENTS.NEW_EMERGENCY, handleNewEmergency);
    socket.on(SOCKET_EVENTS.EMERGENCY_RESOLVED, handleResolved);
    socket.on(SOCKET_EVENTS.EMERGENCY_DELETED, handleDeleted);
    socket.on(SOCKET_EVENTS.STATS_UPDATE, handleStatsUpdate);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleDisconnect);
      socket.off(SOCKET_EVENTS.NEW_EMERGENCY, handleNewEmergency);
      socket.off(SOCKET_EVENTS.EMERGENCY_RESOLVED, handleResolved);
      socket.off(SOCKET_EVENTS.EMERGENCY_DELETED, handleDeleted);
      socket.off(SOCKET_EVENTS.STATS_UPDATE, handleStatsUpdate);
    };
  }, [isAuthenticated, token, fetchStatsOnly]);

  // Initial fetch + 5-second polling fallback whenever Socket.IO is disconnected or connecting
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

  const resolveEmergency = useCallback(
    async (id) => {
      const resolved = await apiService.resolveEmergency(id);
      knownActiveIdsRef.current.delete(id);
      setActiveEmergencies((prev) => prev.filter((item) => item.id !== id));
      setLatestEmergency((prev) => (prev?.id === id ? null : prev));
      await fetchStatsOnly();
      return resolved;
    },
    [fetchStatsOnly]
  );

  return {
    activeEmergencies,
    latestEmergency,
    stats,
    loading,
    error,
    socketConnected,
    refreshLive: () => fetchLive({ silent: false }),
    resolveEmergency,
  };
}
