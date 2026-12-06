import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  BellRing,
  CheckCircle2,
  Cpu,
  History,
  Radio,
  RefreshCw,
  ShieldCheck,
  Siren,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { DeviceStatus } from '../components/DeviceStatus';
import { EmergencyCard } from '../components/EmergencyCard';
import { ImageViewer } from '../components/ImageViewer';
import { MapView } from '../components/MapView';
import { Navbar } from '../components/Navbar';
import { DashboardSkeleton } from '../components/Skeleton';
import { StatCard } from '../components/StatCard';
import { USE_MOCK } from '../config/api';
import { STORAGE_KEYS } from '../config/constants';
import { useAuth } from '../hooks/useAuth';
import { useDeviceStatus } from '../hooks/useDeviceStatus';
import { useEmergencies } from '../hooks/useEmergencies';
import { useHeartbeat } from '../hooks/useHeartbeat';
import { useToast } from '../hooks/useToast';
import { mockApi } from '../services/mockService';
import { formatDateTime } from '../utils/formatDate';
import { playEmergencyAlertSound } from '../utils/soundAlert';
import { timeAgo } from '../utils/timeAgo';

export function Dashboard() {
  const { isAuthenticated, token, forceLogout } = useAuth();
  const { addToast } = useToast();

  const [selectedId, setSelectedId] = useState(null);
  const [newAlertEmergency, setNewAlertEmergency] = useState(null);
  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolving, setResolving] = useState(false);
  const [isMuted, setIsMuted] = useState(
    () => localStorage.getItem(STORAGE_KEYS.MUTED) === 'true'
  );
  const [demoBackendDown, setDemoBackendDown] = useState(false);

  const devicePanelRef = useRef(null);
  const isMutedRef = useRef(isMuted);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEYS.MUTED, String(next));
      return next;
    });
  };

  // Session lock heartbeat (15s)
  useHeartbeat(isAuthenticated);

  // Backend health (10s) & IoT device status (30s threshold)
  const {
    devices,
    devicesLoading,
    deviceSummary,
    backendStatus,
    backendLatency,
    refreshDevices,
    checkHealth,
  } = useDeviceStatus(isAuthenticated);

  const handleNewEmergency = useCallback(
    (emergency) => {
      setNewAlertEmergency(emergency);
      setSelectedId(emergency.id);
      playEmergencyAlertSound(isMutedRef.current);
      addToast({
        variant: 'emergency',
        title: `PANIC ALERT • ${emergency.poleId}`,
        message: `${emergency.poleName} — ${emergency.location?.address || ''}`,
        duration: 7000,
      });
    },
    [addToast]
  );

  const {
    activeEmergencies,
    stats,
    loading,
    error,
    socketConnected,
    refreshLive,
    resolveEmergency,
  } = useEmergencies({
    isAuthenticated,
    token,
    onNewEmergency: handleNewEmergency,
    onSessionRevoked: forceLogout,
  });

  // Determine displayed emergency: selected active emergency, falling back to newest
  const displayedEmergency = useMemo(() => {
    if (activeEmergencies.length === 0) return null;
    if (selectedId) {
      const found = activeEmergencies.find((e) => e.id === selectedId);
      if (found) return found;
    }
    return activeEmergencies[0];
  }, [activeEmergencies, selectedId]);

  const otherActiveEmergencies = useMemo(() => {
    if (!displayedEmergency) return [];
    return activeEmergencies.filter((e) => e.id !== displayedEmergency.id);
  }, [activeEmergencies, displayedEmergency]);

  const handleConfirmResolve = async () => {
    if (!resolveTarget) return;
    setResolving(true);
    try {
      await resolveEmergency(resolveTarget.id);
      if (newAlertEmergency?.id === resolveTarget.id) {
        setNewAlertEmergency(null);
      }
      if (selectedId === resolveTarget.id) {
        setSelectedId(null);
      }
      addToast({
        variant: 'success',
        title: 'Emergency Resolved',
        message: `${resolveTarget.poleId} alert resolved and permanently cleared from active dispatch.`,
      });
      setResolveTarget(null);
    } catch (err) {
      addToast({
        variant: 'error',
        title: 'Resolve Failed',
        message:
          err?.response?.data?.message ||
          'Could not resolve this emergency. Please verify backend connection.',
      });
    } finally {
      setResolving(false);
    }
  };

  const scrollToDevices = () => {
    devicePanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Mock simulation triggers (only active when VITE_USE_MOCK=true)
  const handleSimulateEmergency = () => {
    const created = mockApi.triggerDemoEmergency();
    refreshLive();
    handleNewEmergency(created);
  };

  const handleToggleMockBackendDown = () => {
    const next = mockApi.toggleDemoBackendDown();
    setDemoBackendDown(next);
    checkHealth();
    if (!next) {
      refreshLive();
      refreshDevices();
    }
  };

  const handleToggleMockDevice = (deviceId) => {
    mockApi.toggleDemoDeviceOffline(deviceId);
    refreshDevices();
  };

  const connectedCount =
    devices.length > 0 ? deviceSummary.onlineCount : stats.connectedDevices;
  const totalDevicesCount =
    devices.length > 0 ? deviceSummary.totalCount : stats.totalDevices;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        backendStatus={backendStatus}
        backendLatency={backendLatency}
        isMuted={isMuted}
        onToggleMute={toggleMute}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 py-6 space-y-6">
        {/* Backend Disconnected / Slow Banner */}
        {backendStatus === 'offline' && (
          <div
            role="alert"
            className="rounded-xl border border-[#EF4444] bg-[#240A10]/95 p-4 flex flex-wrap items-center justify-between gap-4 shadow-[0_0_24px_rgba(239,68,68,0.28)]"
          >
            <div className="flex items-center gap-3">
              <WifiOff className="h-5 w-5 text-[#EF4444] shrink-0" />
              <div>
                <p className="font-heading text-base font-bold text-white">
                  Backend Disconnected — Command Link Lost
                </p>
                <p className="text-xs font-medium text-[#CBD5E1]">
                  Unable to reach the Render server. Retrying health ping every 10 seconds.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                checkHealth();
                refreshLive();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/60 bg-[#EF4444]/20 px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#EF4444]/35 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Connection
            </button>
          </div>
        )}

        {backendStatus === 'slow' && (
          <div
            role="status"
            className="rounded-xl border border-[#F59E0B]/60 bg-[#1C1508]/90 px-4 py-3 flex items-center gap-3 text-xs font-medium text-[#FDE68A]"
          >
            <Activity className="h-4 w-4 text-[#F59E0B] shrink-0" />
            <span>
              Backend response latency is elevated ({backendLatency}ms). Real-time
              telemetry may experience brief delays.
            </span>
          </div>
        )}

        {/* Flashing New Emergency Alert Banner */}
        {newAlertEmergency && (
          <div
            role="alert"
            className="animate-emergency-flash rounded-xl border-2 p-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EF4444] text-white">
                <Siren className="h-5 w-5 animate-bounce" />
              </div>
              <div className="min-w-0">
                <p className="font-heading text-lg font-bold uppercase tracking-wider text-white">
                  Incoming Panic Alert • {newAlertEmergency.poleId}
                </p>
                <p className="truncate text-sm font-medium text-white">
                  {newAlertEmergency.poleName} —{' '}
                  {newAlertEmergency.location?.address}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleMute}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-[#05080F]/60 px-3 py-2 text-xs font-semibold text-white hover:bg-[#05080F]/80 transition-colors cursor-pointer"
              >
                {isMuted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5" /> Muted
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" /> Sound On
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setNewAlertEmergency(null)}
                aria-label="Dismiss emergency banner"
                className="rounded-lg border border-white/25 bg-[#05080F]/60 p-2 text-white hover:bg-[#05080F]/80 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Page Header + Transport Indicator + Optional Demo Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-3xl sm:text-[32px] font-bold text-white leading-tight">
              Live Emergency Operations
            </h1>
            <p className="mt-1 text-sm font-medium text-[#CBD5E1]">
              Real-time monitoring via{' '}
              <span className="text-white font-semibold">
                {socketConnected ? 'Socket.IO Live Stream' : '5s Telemetry Polling'}
              </span>
            </p>
          </div>

          {USE_MOCK && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#3B82F6]/40 bg-[#111827]/90 px-3.5 py-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#93C5FD]">
                Demo Controls:
              </span>
              <button
                type="button"
                onClick={handleSimulateEmergency}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#EF4444]/20 border border-[#EF4444]/60 px-3 py-1.5 text-xs font-semibold text-[#FCA5A5] hover:bg-[#EF4444]/35 hover:text-white transition-colors cursor-pointer"
              >
                <BellRing className="h-3.5 w-3.5" />
                Simulate New Alert
              </button>
              <button
                type="button"
                onClick={handleToggleMockBackendDown}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  demoBackendDown
                    ? 'bg-[#22C55E]/20 border-[#22C55E]/50 text-[#86EFAC]'
                    : 'bg-[#1A2235] border-[#2A3550] text-[#CBD5E1] hover:text-white'
                }`}
              >
                <WifiOff className="h-3.5 w-3.5" />
                {demoBackendDown ? 'Restore Backend' : 'Simulate Backend Down'}
              </button>
            </div>
          )}
        </div>

        {/* Fetch Error Alert */}
        {error && backendStatus !== 'offline' && (
          <div
            role="alert"
            className="rounded-xl border border-[#EF4444]/60 bg-[#1F0B10]/90 p-4 flex items-center justify-between gap-4 text-sm font-medium text-[#FCA5A5]"
          >
            <div className="flex items-center gap-2.5">
              <AlertOctagon className="h-5 w-5 text-[#EF4444] shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={refreshLive}
              className="rounded-lg border border-[#EF4444]/50 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#EF4444]/20"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <>
            {/* 4 Stats Cards */}
            <section
              aria-label="Station emergency statistics"
              className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6"
            >
              <StatCard
                label="Total Emergencies Captured"
                value={stats.total}
                subtitle="Active + historical resolved count"
                icon={Radio}
                accent="blue"
              />
              <StatCard
                label="Active Emergencies"
                value={stats.active}
                subtitle={
                  stats.active > 0
                    ? 'Immediate police dispatch required'
                    : 'No unresolved panic triggers'
                }
                icon={Siren}
                accent="red"
                pulseWhenActive
              />
              <StatCard
                label="Resolved Emergencies"
                value={stats.resolved}
                subtitle="Persistent cleared dispatch counter"
                icon={CheckCircle2}
                accent="green"
              />
              <StatCard
                label="Connected Devices"
                value={connectedCount}
                denominator={totalDevicesCount}
                subtitle="ESP32-CAM poles & station buzzer"
                icon={Cpu}
                accent="blue"
                onClick={scrollToDevices}
                actionHint="Inspect nodes ↓"
              />
            </section>

            {/* Active Emergency Workspace OR All Clear Empty State */}
            {activeEmergencies.length === 0 ? (
              <section
                aria-label="No active emergencies"
                className="cmd-card p-10 sm:p-14 flex flex-col items-center justify-center text-center"
              >
                <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E] shadow-[0_0_32px_rgba(34,197,94,0.18)]">
                  <ShieldCheck className="h-10 w-10" aria-hidden="true" />
                </div>
                <h2 className="mt-6 font-heading text-2xl sm:text-3xl font-bold text-white">
                  All Clear — No Active Emergencies
                </h2>
                <p className="mt-2 max-w-md text-sm font-medium text-[#CBD5E1] leading-relaxed">
                  All smart poles in your station jurisdiction are standing by. Any
                  panic button trigger will immediately appear here with live camera
                  capture and coordinates.
                </p>
                <Link
                  to="/history"
                  className="mt-6 inline-flex items-center gap-2 rounded-lg border border-[#3B82F6]/50 bg-[#3B82F6]/15 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#93C5FD] hover:bg-[#3B82F6]/25 hover:text-white transition-colors"
                >
                  <History className="h-4 w-4" />
                  View Emergency History
                </Link>
              </section>
            ) : (
              <section aria-label="Active emergency dispatch" className="space-y-6">
                {/* Other Active Emergencies Strip */}
                {otherActiveEmergencies.length > 0 && (
                  <div className="cmd-card p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#FCA5A5]">
                        Other Active Emergencies ({otherActiveEmergencies.length})
                      </span>
                      <span className="text-xs font-medium text-[#CBD5E1]">
                        Select an alert to inspect &amp; resolve
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {activeEmergencies.map((item, idx) => {
                        const isSelected = item.id === displayedEmergency?.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedId(item.id)}
                            className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'border-[#EF4444] bg-[#EF4444]/20 text-white shadow-[0_0_16px_rgba(239,68,68,0.25)]'
                                : 'border-[#2A3550] bg-[#0A0F1C] text-[#CBD5E1] hover:border-[#3B82F6] hover:text-white'
                            }`}
                          >
                            <span
                              className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                                idx === 0
                                  ? 'bg-[#EF4444] animate-ping'
                                  : 'bg-[#F59E0B]'
                              }`}
                            />
                            <div>
                              <p className="text-xs font-bold text-white">
                                {item.poleId} — {item.poleName}
                              </p>
                              <p className="text-[11px] font-medium text-[#CBD5E1]">
                                {idx === 0 ? 'Newest • ' : ''}
                                {timeAgo(item.createdAt)}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Two-Column Emergency Details + Camera Capture */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  <div className="lg:col-span-5 flex flex-col">
                    <EmergencyCard
                      emergency={displayedEmergency}
                      isLatest={displayedEmergency?.id === activeEmergencies[0]?.id}
                      highlighted={newAlertEmergency?.id === displayedEmergency?.id}
                      onResolveClick={(item) => setResolveTarget(item)}
                    />
                  </div>
                  <div className="lg:col-span-7 flex flex-col">
                    <ImageViewer
                      imageUrl={displayedEmergency?.imageUrl}
                      alt={`ESP32-CAM snapshot from ${displayedEmergency?.poleId}`}
                      caption={`${displayedEmergency?.poleId} • ${formatDateTime(
                        displayedEmergency?.createdAt
                      )}`}
                      fileName={`${displayedEmergency?.poleId}-${displayedEmergency?.id}.jpg`}
                    />
                  </div>
                </div>

                {/* Leaflet Map Below */}
                <MapView
                  lat={displayedEmergency?.location?.lat}
                  lng={displayedEmergency?.location?.lng}
                  poleId={displayedEmergency?.poleId}
                  poleName={displayedEmergency?.poleName}
                  address={displayedEmergency?.location?.address}
                />
              </section>
            )}

            {/* Device Connectivity Panel */}
            <div ref={devicePanelRef}>
              <DeviceStatus
                devices={devices}
                loading={devicesLoading}
                onRefresh={refreshDevices}
                onToggleMockDevice={USE_MOCK ? handleToggleMockDevice : undefined}
              />
            </div>
          </>
        )}
      </main>

      {/* Resolve Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(resolveTarget)}
        title="Confirm Emergency Resolution"
        message={
          resolveTarget
            ? `Are you sure you want to mark ${resolveTarget.poleId} (${resolveTarget.poleName}) as resolved? This will permanently delete the active record and increment your station's Resolved Emergencies counter.`
            : ''
        }
        confirmLabel="Resolve & Permanently Delete"
        cancelLabel="Keep Active"
        tone="danger"
        loading={resolving}
        onConfirm={handleConfirmResolve}
        onClose={() => {
          if (!resolving) setResolveTarget(null);
        }}
      />
    </div>
  );
}
