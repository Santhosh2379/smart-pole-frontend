import { Cpu, MapPin, Radio, RefreshCw, Volume2, Wifi, WifiOff } from 'lucide-react';
import { timeAgo } from '../utils/timeAgo';
import { SkeletonBox } from './Skeleton';

/**
 * Displays live connectivity of smart poles and station buzzer hardware
 * strictly from GET /api/devices (no client-side mock toggles or overrides).
 */
export function DeviceStatus({
  devices = [],
  loading = false,
  connectedCount,
  totalCount,
  onRefresh,
}) {
  const displayConnected =
    Number.isFinite(Number(connectedCount)) ? Number(connectedCount) : 0;
  const displayTotal =
    Number.isFinite(Number(totalCount)) ? Number(totalCount) : devices.length;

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
              Station node connectivity •{' '}
              <span className="text-white font-semibold">
                {displayConnected} / {displayTotal}
              </span>{' '}
              devices online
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
            const isOnline = device.status === 'online';
            const isBuzzer =
              (device.id || '').toLowerCase().includes('buzz') ||
              (device.name || '').toLowerCase().includes('buzzer');
            const IconComponent = isBuzzer ? Volume2 : Radio;

            return (
              <div
                key={device.id}
                className={`rounded-xl border p-4 flex items-start justify-between gap-3 transition-colors ${
                  isOnline
                    ? 'border-[#2A3550] bg-[#0A0F1C]/85'
                    : 'border-[#EF4444]/45 bg-[#1B0C11]/70'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                      isOnline
                        ? 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#86EFAC]'
                        : 'bg-[#EF4444]/15 border-[#EF4444]/40 text-[#FCA5A5]'
                    }`}
                  >
                    <IconComponent className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {device.name || device.id}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#CBD5E1]">
                      ID: <span className="text-white">{device.id}</span> • Last seen{' '}
                      <span className="text-white">
                        {device.lastSeen ? timeAgo(device.lastSeen) : 'Never'}
                      </span>
                    </p>
                    {device.location?.address && (
                      <p className="mt-1 flex items-center gap-1 truncate text-[11px] font-medium text-[#CBD5E1]">
                        <MapPin className="h-3 w-3 shrink-0 text-[#93C5FD]" aria-hidden="true" />
                        <span className="truncate">{device.location.address}</span>
                      </p>
                    )}
                  </div>
                </div>

                <span
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider border ${
                    isOnline
                      ? 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#86EFAC]'
                      : 'bg-[#EF4444]/15 border-[#EF4444]/50 text-[#FCA5A5]'
                  }`}
                >
                  {isOnline ? (
                    <Wifi className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <WifiOff className="h-3 w-3" aria-hidden="true" />
                  )}
                  {isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
