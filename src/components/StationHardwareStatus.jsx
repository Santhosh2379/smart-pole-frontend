import { BellRing, CheckCircle2, Cpu, Volume2, Wifi, WifiOff } from 'lucide-react';

/**
 * Displays live synchronized status for the station's physical ESP32 alert hardware
 * (GPIO 25 = Buzzer, GPIO 27 = LED). The backend triggers the ESP32 directly on panic
 * upload; the frontend strictly observes and syncs its 30s status without re-emitting.
 */
export function StationHardwareStatus({
  buzzerDeviceId,
  isAlerting = false,
  remainingSeconds = 0,
  devices = [],
}) {
  const matchedDevice = buzzerDeviceId
    ? devices.find((d) => d.id === buzzerDeviceId)
    : null;
  const deviceOnline = matchedDevice ? matchedDevice.status === 'online' : null;

  return (
    <section
      aria-label="Station Alert Hardware Status"
      className={`cmd-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-200 ${
        isAlerting
          ? 'border-[#EF4444]/80 bg-[#1F0B10]/85 shadow-[0_0_24px_rgba(239,68,68,0.22)]'
          : ''
      }`}
    >
      <div className="flex items-start sm:items-center gap-3.5 min-w-0">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${
            isAlerting
              ? 'bg-[#EF4444]/20 border-[#EF4444]/70 text-[#FCA5A5] animate-pulse'
              : 'bg-[#3B82F6]/15 border-[#3B82F6]/40 text-[#93C5FD]'
          }`}
        >
          {isAlerting ? (
            <BellRing className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Volume2 className="h-5 w-5" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#CBD5E1]">
              Station Alert Hardware Status
            </span>
            {buzzerDeviceId && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#2A3550] bg-[#0A0F1C] px-2 py-0.5 text-xs font-semibold text-[#93C5FD]">
                <Cpu className="h-3 w-3" aria-hidden="true" />
                {buzzerDeviceId}
              </span>
            )}
          </div>

          <p
            className={`font-heading text-lg sm:text-xl font-bold leading-snug ${
              isAlerting ? 'text-[#FCA5A5]' : 'text-white'
            }`}
          >
            {isAlerting
              ? `Station Buzzer & LED Triggered (GPIO 25 / 27) — Active (${remainingSeconds}s)`
              : 'Station Buzzer & LED — Standby'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        {deviceOnline !== null && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              deviceOnline
                ? 'border-[#22C55E]/45 bg-[#22C55E]/10 text-[#86EFAC]'
                : 'border-[#EF4444]/50 bg-[#EF4444]/15 text-[#FCA5A5]'
            }`}
          >
            {deviceOnline ? (
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {deviceOnline ? 'Hardware Online' : 'Hardware Offline'}
          </span>
        )}

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${
            isAlerting
              ? 'border-[#EF4444]/70 bg-[#EF4444]/20 text-[#FCA5A5]'
              : 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#86EFAC]'
          }`}
        >
          {isAlerting ? (
            <>
              <span className="h-2 w-2 rounded-full bg-[#EF4444] animate-ping" />
              Active ({remainingSeconds}s)
            </>
          ) : (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Standby
            </>
          )}
        </span>
      </div>
    </section>
  );
}
