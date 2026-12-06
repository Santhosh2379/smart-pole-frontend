import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Radio,
  ShieldAlert,
} from 'lucide-react';
import { POLLING_INTERVALS } from '../config/constants';
import { formatDateTime } from '../utils/formatDate';
import { formatElapsed } from '../utils/timeAgo';

export function EmergencyCard({
  emergency,
  isLatest = true,
  highlighted = false,
  onResolveClick,
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, POLLING_INTERVALS.ELAPSED_TICK_MS);
    return () => clearInterval(timer);
  }, []);

  if (!emergency) return null;

  const isActive = emergency.status === 'active';
  const elapsed = formatElapsed(emergency.createdAt, nowMs);

  return (
    <article
      className={`cmd-card p-6 flex flex-col justify-between gap-6 transition-all duration-300 ${
        highlighted
          ? 'border-[#EF4444] ring-2 ring-[#EF4444]/40 shadow-[0_0_32px_rgba(239,68,68,0.28)]'
          : ''
      }`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#93C5FD]">
              {isLatest ? 'Latest Emergency Dispatch' : 'Selected Active Dispatch'}
            </span>
          </div>
          <h2 className="mt-1 font-heading text-2xl sm:text-[28px] font-bold text-white leading-tight">
            {emergency.poleName}
          </h2>
          <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
            Incident ID: <span className="text-white">{emergency.id}</span>
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider border ${
            isActive
              ? 'bg-[#EF4444]/20 border-[#EF4444]/65 text-[#FCA5A5]'
              : 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#86EFAC]'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isActive ? 'bg-[#EF4444] animate-ping' : 'bg-[#22C55E]'
            }`}
          />
          {isActive ? 'Active Alert' : 'Resolved'}
        </span>
      </div>

      {/* Telemetry Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-lg border border-[#2A3550] bg-[#0A0F1C]/80 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
            <Radio className="h-4 w-4 text-[#3B82F6]" aria-hidden="true" />
            Pole ID
          </div>
          <p className="mt-1.5 font-heading text-xl font-bold text-white">
            {emergency.poleId}
          </p>
        </div>

        <div className="rounded-lg border border-[#2A3550] bg-[#0A0F1C]/80 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
            <Clock className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
            Time Elapsed
          </div>
          <p className="mt-1.5 font-heading text-xl font-bold text-[#FCA5A5] tabular-nums">
            {elapsed} ago
          </p>
        </div>

        <div className="sm:col-span-2 rounded-lg border border-[#2A3550] bg-[#0A0F1C]/80 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
            <MapPin className="h-4 w-4 text-[#3B82F6]" aria-hidden="true" />
            Location Address
          </div>
          <p className="mt-1.5 text-base font-medium text-white">
            {emergency.location?.address || 'Address unavailable'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-[#CBD5E1]">
            <span className="inline-flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-[#93C5FD]" aria-hidden="true" />
              Lat:{' '}
              {Number.isFinite(Number(emergency.location?.lat))
                ? Number(emergency.location.lat).toFixed(5)
                : 'N/A'}
            </span>
            <span>
              Lng:{' '}
              {Number.isFinite(Number(emergency.location?.lng))
                ? Number(emergency.location.lng).toFixed(5)
                : 'N/A'}
            </span>
          </div>
        </div>

        <div className="sm:col-span-2 rounded-lg border border-[#2A3550] bg-[#0A0F1C]/80 p-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#CBD5E1]">
              Panic Button Pressed At
            </span>
            <p className="mt-1 text-sm font-semibold text-white">
              {formatDateTime(emergency.createdAt)}
            </p>
          </div>
          <ShieldAlert className="h-5 w-5 text-[#EF4444]" aria-hidden="true" />
        </div>
      </div>

      {/* Action Button */}
      {isActive && (
        <button
          type="button"
          onClick={() => onResolveClick(emergency)}
          className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] active:scale-[0.99] px-5 py-3.5 text-sm font-bold uppercase tracking-wider text-[#05080F] shadow-[0_0_24px_rgba(34,197,94,0.28)] transition-all duration-200 cursor-pointer"
        >
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          Mark as Resolved &amp; Clear Alert
        </button>
      )}
    </article>
  );
}
