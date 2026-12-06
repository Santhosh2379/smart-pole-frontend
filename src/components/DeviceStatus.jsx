import { Cpu, Radio, RefreshCw, Volume2, Wifi, WifiOff } from 'lucide-react';
import { USE_MOCK } from '../config/api';
import { THRESHOLDS } from '../config/constants';
import { timeAgo } from '../utils/timeAgo';
import { SkeletonBox } from './Skeleton';

/**
 * Displays live connectivity of all smart poles (ESP32-CAM) and station buzzer units.
 * A device is marked ONLINE when its last heartbeat arrived within 30 seconds.
 */
export function DeviceStatus({
  devices = [],
  loading = false,
  onRefresh,
  onToggleMockDevice,
}) {
  const onlineCount = devices.filter((d) => d.isOnline).length;

  return (
    <section
      aria-labelledby="device-connectivity-heading"
      className="cmd-card p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/40 text-[#93C5FD]">
            <Cpu className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="device-connectivity-heading"
              className="font-heading text-xl font-bold text-white leading-tight"
            >
              Connected Hardware &amp; Pole Telemetry
            </h2>
            <p className="text-xs font-medium text-[#CBD5E1]">
              Online if last heartbeat &le; {THRESHOLDS.DEVICE_ONLINE_SECONDS}s •{' '}
              <span className="text-white font-semibold">
                {onlineCount} / {devices.length}
              </span>{' '}
              devices active
            </p>
          </div>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2A3550] bg-[#1A2235] px-3 py-2 text-xs font-semibold text-white hover:border-[#3B82F6] transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh Telemetry
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((idx) => (
            <SkeletonBox key={idx} className="h-20 w-full" />
          ))}
        </div>
      ) : devices.length === 0 ? (
        <div className="rounded-xl border border-[#2A3550] bg-[#0A0F1C]/80 p-6 text-center text-sm font-medium text-[#CBD5E1]">
          No IoT poles or station buzzers registered to this station yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {devices.map((device) => {
            const isBuzzer = (device.type || '').toLowerCase().includes('buzzer');
            const IconComponent = isBuzzer ? Volume2 : Radio;

            return (
              <div
                key={device.id}
                className={`rounded-xl border p-4 flex items-start justify-between gap-3 transition-colors ${
                  device.isOnline
                    ? 'border-[#2A3550] bg-[#0A0F1C]/85'
                    : 'border-[#EF4444]/45 bg-[#1B0C11]/70'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                      device.isOnline
                        ? 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#86EFAC]'
                        : 'bg-[#EF4444]/15 border-[#EF4444]/40 text-[#FCA5A5]'
                    }`}
                  >
                    <IconComponent className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {device.name}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#CBD5E1]">
                      {device.type || 'ESP32 Node'} • Last seen{' '}
                      <span className="text-white">{timeAgo(device.lastSeen)}</span>
                    </p>
                    {USE_MOCK && onToggleMockDevice && (
                      <button
                        type="button"
                        onClick={() => onToggleMockDevice(device.id)}
                        className="mt-2 text-[11px] font-semibold text-[#93C5FD] hover:underline cursor-pointer"
                      >
                        [Demo] Toggle {device.isOnline ? 'Offline' : 'Online'}
                      </button>
                    )}
                  </div>
                </div>

                <span
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider border ${
                    device.isOnline
                      ? 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#86EFAC]'
                      : 'bg-[#EF4444]/15 border-[#EF4444]/50 text-[#FCA5A5]'
                  }`}
                >
                  {device.isOnline ? (
                    <Wifi className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <WifiOff className="h-3 w-3" aria-hidden="true" />
                  )}
                  {device.isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
