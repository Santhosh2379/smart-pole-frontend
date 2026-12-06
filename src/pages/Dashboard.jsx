import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  History,
  Loader2,
  MapPin,
  Radio,
  RefreshCw,
  ShieldCheck,
  Siren,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { AlertOverlay } from '../components/AlertOverlay';
import { ConfirmModal } from '../components/ConfirmModal';
import { DeviceStatus } from '../components/DeviceStatus';
import { EmergencyCard } from '../components/EmergencyCard';
import { ImageViewer } from '../components/ImageViewer';
import { MapView } from '../components/MapView';
import { Navbar } from '../components/Navbar';
import { DashboardSkeleton } from '../components/Skeleton';
import { StatCard } from '../components/StatCard';
import { StationHardwareStatus } from '../components/StationHardwareStatus';
import { STORAGE_KEYS } from '../config/constants';
import { useAlertTimer } from '../hooks/useAlertTimer';
import { useAuth } from '../hooks/useAuth';
import { useDeviceStatus } from '../hooks/useDeviceStatus';
import { useEmergencies } from '../hooks/useEmergencies';
import { useHeartbeat } from '../hooks/useHeartbeat';
import { useToast } from '../hooks/useToast';
import { formatDateTime } from '../utils/formatDate';
import { playEmergencyAlertSound } from '../utils/soundAlert';
import { timeAgo } from '../utils/timeAgo';

export function Dashboard() {
  const { isAuthenticated, token, station, alertDurationSeconds } = useAuth();
  const { addToast } = useToast();

  const [selectedId, setSelectedId] = useState(null);
  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolving, setResolving] = useState(false);
  const [isMuted, setIsMuted] = useState(
    () => localStorage.getItem(STORAGE_KEYS.MUTED) === 'true'
  );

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

  // 30-second (or backend alertDurationSeconds) alert countdown & flicker controller
  const {
    alertEmergency,
    isAlerting,
    remainingSeconds,
    triggerAlert,
    resumeAlertFromLatest,
    stopAlert,
  } = useAlertTimer(alertDurationSeconds);

  const handleInitialLatest = useCallback(
    (emergency) => {
      resumeAlertFromLatest(emergency);
    },
    [resumeAlertFromLatest]
  );

  const handleNewEmergency = useCallback(
    (emergency) => {
      triggerAlert(emergency);
      setSelectedId(emergency.id);
      playEmergencyAlertSound(isMutedRef.current);
      addToast({
        variant: 'emergency',
        title: `PANIC ALERT • ${emergency.poleId}`,
        message: `${emergency.poleName} — ${emergency.location?.address || ''}`,
        duration: 7000,
      });
    },
    [triggerAlert, addToast]
  );

  const handleEmergencyStopped = useCallback(
    (stoppedId) => {
      stopAlert(stoppedId);
      setSelectedId((prev) => (prev === stoppedId ? null : prev));
    },
    [stopAlert]
  );

  const {
    activeEmergencies,
    latestEmergency,
    stats,
    loading,
    error,
    socketConnected,
    refreshLive,
    resolveEmergency,
  } = useEmergencies({
    isAuthenticated,
    token,
    onInitialLatest: handleInitialLatest,
    onNewEmergency: handleNewEmergency,
    onEmergencyStopped: handleEmergencyStopped,
  });

  // Backend health (with 60s Render cold-start grace) & device list
  const {
    devices,
    devicesLoading,
    backendStatus,
    backendLatency,
    refreshDevices,
    checkHealth,
  } = useDeviceStatus(isAuthenticated, socketConnected);

  // Determine displayed emergency: selected active emergency, falling back to latest active
  const displayedEmergency = useMemo(() => {
    if (activeEmergencies.length === 0) {
      return latestEmergency?.status === 'active' ? latestEmergency : null;
    }
    if (selectedId) {
      const found = activeEmergencies.find((e) => e.id === selectedId);
      if (found) return found;
    }
    return activeEmergencies[0];
  }, [activeEmergencies, latestEmergency, selectedId]);

  const otherActiveEmergencies = useMemo(() => {
    if (!displayedEmergency) return [];
    return activeEmergencies.filter((e) => e.id !== displayedEmergency.id);
  }, [activeEmergencies, displayedEmergency]);

  const handleConfirmResolve = async () => {
    if (!resolveTarget) return;
    setResolving(true);
    try {
      await resolveEmergency(resolveTarget.id);
      stopAlert(resolveTarget.id);
      if (selectedId === resolveTarget.id) {
        setSelectedId(null);
      }
      addToast({
        variant: 'success',
        title: 'Emergency Resolved',
        message: `${resolveTarget.poleId} alert marked as resolved.`,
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

  const stationJurisdiction = [station?.area, station?.city]
    .filter(Boolean)
    .join(', ');

  const alertLat = Number(alertEmergency?.location?.lat);
  const alertLng = Number(alertEmergency?.location?.lng);
  const hasAlertCoords =
    alertEmergency?.location?.lat !== undefined &&
    alertEmergency?.location?.lng !== undefined &&
    Number.isFinite(alertLat) &&
    Number.isFinite(alertLng);

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* GPU-composited 30s pulsing red screen border overlay */}
      <AlertOverlay active={isAlerting} />

      <Navbar
        backendStatus={backendStatus}
        backendLatency={backendLatency}
        isMuted={isMuted}
        onToggleMute={toggleMute}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 py-6 space-y-6">
        {/* Render Cold-Start Connecting Banner (up to 60s) */}
        {backendStatus === 'connecting' && (
          <div
            role="status"
            className="rounded-xl border border-[#3B82F6]/50 bg-[#0D1729]/95 p-4 flex items-center gap-3 text-sm font-medium text-[#93C5FD]"
          >
            <Loader2 className="h-5 w-5 animate-spin text-[#3B82F6] shrink-0" />
            <span>
              Connecting to server... Waking backend service on Render (may take up to 60 seconds).
            </span>
          </div>
        )}

        {/* Backend Disconnected Banner (only after >60s repeated failures) */}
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
                refreshDevices();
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

        {/* 30-Second Active Emergency Alert Banner */}
        {isAlerting && alertEmergency && (
          <div
            role="alert"
            aria-live="assertive"
            className="animate-emergency-flash rounded-xl border-2 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#EF4444] text-white">
                <Siren className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <p className="font-heading text-xl font-bold uppercase tracking-wider text-white">
                    Emergency Alert • {alertEmergency.poleName} ({alertEmergency.poleId})
                  </p>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#05080F]/75 border border-[#FCA5A5]/60 px-2.5 py-0.5 text-xs font-bold text-[#FCA5A5] tabular-nums">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {remainingSeconds}s remaining
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-white">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#FCA5A5]" aria-hidden="true" />
                    {alertEmergency.location?.address || 'Address unavailable'}
                  </span>
                  {hasAlertCoords && (
                    <a
                      href={`https://www.google.com/maps?q=${alertLat},${alertLng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#93C5FD] hover:text-white underline underline-offset-2"
                    >
                      {alertLat.toFixed(5)}, {alertLng.toFixed(5)}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                  <span className="text-[#CBD5E1]">
                    Triggered: {formatDateTime(alertEmergency.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={toggleMute}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-[#05080F]/70 px-3 py-2 text-xs font-semibold text-white hover:bg-[#05080F]/90 transition-colors cursor-pointer"
              >
                {isMuted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5" /> Muted
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" /> Mute Alert
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setResolveTarget(alertEmergency)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#05080F] shadow-[0_0_16px_rgba(34,197,94,0.35)] transition-colors cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Resolve
              </button>
            </div>
          </div>
        )}

        {/* Page Header + Transport Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-3xl sm:text-[32px] font-bold text-white leading-tight">
              Live Emergency Operations
            </h1>
            <p className="mt-1 text-sm font-medium text-[#CBD5E1]">
              {stationJurisdiction ? `${stationJurisdiction} • ` : ''}
              Real-time monitoring via{' '}
              <span className="text-white font-semibold">
                {socketConnected
                  ? 'Socket.IO /dashboard Stream'
                  : '5s Telemetry Polling Fallback'}
              </span>
            </p>
          </div>
        </div>

        {/* Fetch Error Alert */}
        {error && backendStatus !== 'offline' && backendStatus !== 'connecting' && (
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
            {/* 4 Stats Cards (strictly sourced from /api/stats and stats:update) */}
            <section
              aria-label="Station emergency statistics"
              className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6"
            >
              <StatCard
                label="Total Emergencies Captured"
                value={stats.total}
                subtitle="Authoritative station total"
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
                value={stats.connectedDevices}
                denominator={stats.totalDevices}
                subtitle="ESP32-CAM poles & station buzzer"
                icon={Cpu}
                accent="blue"
                onClick={scrollToDevices}
                actionHint="Inspect nodes ↓"
              />
            </section>

            {/* Police Station ESP32 Hardware Status (GPIO 25 Buzzer / GPIO 27 LED) */}
            <StationHardwareStatus
              buzzerDeviceId={station?.buzzerDeviceId}
              isAlerting={isAlerting}
              remainingSeconds={remainingSeconds}
              devices={devices}
            />

            {/* Active Emergency Workspace OR All Clear Empty State */}
            {!displayedEmergency ? (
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
                      highlighted={
                        isAlerting && alertEmergency?.id === displayedEmergency?.id
                      }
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
                connectedCount={stats.connectedDevices}
                totalCount={stats.totalDevices}
                onRefresh={refreshDevices}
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
            ? `Mark ${resolveTarget.poleId} (${resolveTarget.poleName}) as resolved? This will stop the active alert and update your station's Resolved Emergencies counter.`
            : ''
        }
        confirmLabel="Confirm Resolve"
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
