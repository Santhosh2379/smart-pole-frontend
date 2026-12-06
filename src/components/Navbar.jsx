import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  History,
  LogOut,
  Menu,
  Radio,
  Shield,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { POLLING_INTERVALS } from '../config/constants';
import { useAuth } from '../hooks/useAuth';
import { formatTimeOnly } from '../utils/formatDate';
import { Logo } from './Logo';

const BACKEND_BADGES = {
  connecting: {
    label: 'Connecting to server...',
    dot: 'bg-[#3B82F6] animate-pulse',
    wrap: 'border-[#3B82F6]/45 bg-[#3B82F6]/10 text-[#93C5FD]',
  },
  online: {
    label: 'Backend Online',
    dot: 'bg-[#22C55E]',
    wrap: 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#86EFAC]',
  },
  slow: {
    label: 'Backend Slow',
    dot: 'bg-[#F59E0B]',
    wrap: 'border-[#F59E0B]/50 bg-[#F59E0B]/10 text-[#FDE68A]',
  },
  offline: {
    label: 'Backend Offline',
    dot: 'bg-[#EF4444]',
    wrap: 'border-[#EF4444]/60 bg-[#EF4444]/15 text-[#FCA5A5]',
  },
};

export function Navbar({
  backendStatus = 'connecting',
  backendLatency = null,
  isMuted = false,
  onToggleMute,
}) {
  const { station, logout } = useAuth();
  const navigate = useNavigate();
  const [clock, setClock] = useState(() => formatTimeOnly(new Date()));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(formatTimeOnly(new Date()));
    }, POLLING_INTERVALS.ELAPSED_TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const badge = BACKEND_BADGES[backendStatus] || BACKEND_BADGES.connecting;
  const stationLabel =
    station?.name || station?.stationName || station?.stationId || 'Police Station';

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-all duration-200 ${
      isActive
        ? 'bg-[#3B82F6] text-white shadow-[0_0_18px_rgba(59,130,246,0.35)]'
        : 'text-[#CBD5E1] hover:bg-[#1A2235] hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#2A3550] bg-[#0A0F1C]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 py-3">
        {/* Left: Brand & Station Name */}
        <div className="flex items-center gap-4 min-w-0">
          <NavLink
            to="/dashboard"
            aria-label="Sentinel Pole Live Dashboard"
            className="shrink-0 rounded-lg focus-visible:outline-[#3B82F6]"
          >
            <Logo variant="full" size="sm" />
          </NavLink>

          <div className="hidden lg:flex items-center gap-2 rounded-lg border border-[#2A3550] bg-[#111827] px-3 py-1.5">
            <Shield className="h-4 w-4 text-[#3B82F6] shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[240px] text-xs font-semibold text-white">
              {stationLabel}
            </span>
          </div>
        </div>

        {/* Center/Desktop Navigation */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-2">
          <NavLink to="/dashboard" className={navLinkClass}>
            <Radio className="h-4 w-4" aria-hidden="true" />
            Dashboard
          </NavLink>
          <NavLink to="/history" className={navLinkClass}>
            <History className="h-4 w-4" aria-hidden="true" />
            History
          </NavLink>
        </nav>

        {/* Right: Telemetry Status, Clock, Sound Toggle, Logout */}
        <div className="hidden md:flex items-center gap-3">
          <div
            title={
              backendLatency !== null
                ? `Last health ping: ${backendLatency}ms`
                : 'Backend health monitor'
            }
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${badge.wrap}`}
          >
            <span className={`h-2 w-2 rounded-full ${badge.dot}`} />
            <span>{badge.label}</span>
          </div>

          <div
            aria-label="Live command clock"
            className="inline-flex items-center gap-2 rounded-lg border border-[#2A3550] bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white tabular-nums"
          >
            <Activity className="h-3.5 w-3.5 text-[#3B82F6]" aria-hidden="true" />
            {clock}
          </div>

          {onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute alert sound' : 'Mute alert sound'}
              title={isMuted ? 'Alert sound muted' : 'Alert sound enabled'}
              className={`rounded-lg border p-2 transition-colors cursor-pointer ${
                isMuted
                  ? 'border-[#F59E0B]/50 bg-[#F59E0B]/10 text-[#FDE68A]'
                  : 'border-[#2A3550] bg-[#111827] text-[#CBD5E1] hover:text-white'
              }`}
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2A3550] bg-[#1A2235] px-3.5 py-2 text-xs font-semibold text-white hover:border-[#EF4444]/60 hover:bg-[#EF4444]/15 hover:text-[#FCA5A5] transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Logout
          </button>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="md:hidden rounded-lg border border-[#2A3550] bg-[#111827] p-2 text-white"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown Panel */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#2A3550] bg-[#0A0F1C] px-4 py-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Shield className="h-4 w-4 text-[#3B82F6]" />
              <span>{stationLabel}</span>
            </div>
            <span className="text-xs font-semibold text-[#CBD5E1] tabular-nums">
              {clock}
            </span>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${badge.wrap}`}
          >
            <span className={`h-2 w-2 rounded-full ${badge.dot}`} />
            <span>{badge.label}</span>
          </div>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
            <NavLink
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className={navLinkClass}
            >
              <Radio className="h-4 w-4" />
              Live Dashboard
            </NavLink>
            <NavLink
              to="/history"
              onClick={() => setMobileMenuOpen(false)}
              className={navLinkClass}
            >
              <History className="h-4 w-4" />
              Emergency History
            </NavLink>
          </nav>

          <div className="flex items-center gap-3 pt-2 border-t border-[#2A3550]">
            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-[#2A3550] bg-[#111827] px-3 py-2 text-xs font-semibold text-white"
              >
                {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                {isMuted ? 'Unmute Sound' : 'Mute Sound'}
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-[#EF4444]/50 bg-[#EF4444]/15 px-3 py-2 text-xs font-semibold text-[#FCA5A5]"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
