import { useEffect, useId, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { USE_MOCK } from '../config/api';
import { useAuth } from '../hooks/useAuth';

export function Login() {
  const { isAuthenticated, login, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [stationId, setStationId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ stationId: false, password: false });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const stationInputId = useId();
  const passwordInputId = useId();
  const stationErrorId = useId();
  const passwordErrorId = useId();

  useEffect(() => {
    if (isAuthenticated) {
      const target = location.state?.from?.pathname || '/dashboard';
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, navigate, location.state]);

  const stationValid = stationId.trim().length >= 3;
  const passwordValid = password.length >= 4;

  const showStationError = (touched.stationId || submitted) && !stationValid;
  const showPasswordError = (touched.password || submitted) && !passwordValid;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setErrorMsg('');
    clearSessionNotice();

    if (!stationValid || !passwordValid) {
      return;
    }

    setLoading(true);
    try {
      await login({
        stationId: stationId.trim(),
        password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const status = err?.response?.status;
      const serverMessage = err?.response?.data?.message;

      if (status === 409) {
        setErrorMsg(
          serverMessage ||
            'This station dashboard is already active on another device.'
        );
      } else if (status === 401 || status === 400) {
        setErrorMsg(
          serverMessage ||
            'Invalid Station ID or password. Please verify your station credentials.'
        );
      } else if (!err?.response) {
        setErrorMsg(
          'Server unreachable. Unable to connect to the Smart Pole backend service.'
        );
      } else {
        setErrorMsg(serverMessage || 'Authentication failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const applyDemoPreset = (id, pass) => {
    setStationId(id);
    setPassword(pass);
    setErrorMsg('');
    setSubmitted(false);
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <Logo variant="full" size="lg" />
          <p className="mt-3 text-sm font-medium text-[#CBD5E1]">
            Authorized Police Station Dispatch Portal
          </p>
        </div>

        {/* Session Expired / Forced Logout Notice */}
        {sessionNotice && (
          <div
            role="alert"
            className="rounded-xl border border-[#F59E0B]/60 bg-[#1C1508]/90 p-4 flex items-start gap-3"
          >
            <ShieldAlert className="h-5 w-5 text-[#F59E0B] shrink-0 mt-0.5" />
            <div className="text-sm font-medium text-[#FDE68A]">
              {sessionNotice}
            </div>
          </div>
        )}

        {/* Login Card */}
        <section className="cmd-card p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-heading text-2xl font-bold text-white">
              Station Sign In
            </h1>
            <p className="mt-1 text-sm font-medium text-[#CBD5E1]">
              One active console session is permitted per police station.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-[#EF4444]/70 bg-[#EF4444]/15 p-3.5 flex items-start gap-2.5 text-sm font-medium text-[#FCA5A5]"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-[#EF4444] mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Station ID */}
            <div>
              <label
                htmlFor={stationInputId}
                className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#CBD5E1] mb-2"
              >
                Station ID / Username
              </label>
              <div className="relative">
                <UserCheck
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#CBD5E1]"
                  aria-hidden="true"
                />
                <input
                  id={stationInputId}
                  name="stationId"
                  type="text"
                  required
                  minLength={3}
                  autoComplete="username"
                  placeholder="e.g. STN-CENTRAL-01"
                  value={stationId}
                  onChange={(e) => setStationId(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, stationId: true }))}
                  aria-invalid={showStationError ? 'true' : 'false'}
                  aria-describedby={showStationError ? stationErrorId : undefined}
                  className={`cmd-input w-full rounded-lg border bg-[#0A0F1C] pl-10 pr-4 py-3 text-sm font-medium text-white placeholder-[#CBD5E1]/50 transition-colors focus:outline-none focus:ring-2 focus:ring-[#3B82F6] ${
                    showStationError
                      ? 'user-invalid-fallback border-[#EF4444]'
                      : 'border-[#2A3550]'
                  }`}
                />
              </div>
              {showStationError && (
                <p
                  id={stationErrorId}
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#FCA5A5]"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  Enter a valid Station ID (at least 3 characters).
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor={passwordInputId}
                className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#CBD5E1] mb-2"
              >
                Station Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#CBD5E1]"
                  aria-hidden="true"
                />
                <input
                  id={passwordInputId}
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={4}
                  autoComplete="current-password"
                  placeholder="Enter station password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                  aria-invalid={showPasswordError ? 'true' : 'false'}
                  aria-describedby={showPasswordError ? passwordErrorId : undefined}
                  className={`cmd-input w-full rounded-lg border bg-[#0A0F1C] pl-10 pr-11 py-3 text-sm font-medium text-white placeholder-[#CBD5E1]/50 transition-colors focus:outline-none focus:ring-2 focus:ring-[#3B82F6] ${
                    showPasswordError
                      ? 'user-invalid-fallback border-[#EF4444]'
                      : 'border-[#2A3550]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {showPasswordError && (
                <p
                  id={passwordErrorId}
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#FCA5A5]"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  Password must be at least 4 characters.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] active:scale-[0.99] px-5 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-[0_0_24px_rgba(59,130,246,0.35)] transition-all duration-200 disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Authenticating Station...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Access Command Dashboard
                </>
              )}
            </button>
          </form>
        </section>

        {/* Mock Mode Quick-Preview Helper */}
        {USE_MOCK && (
          <aside className="cmd-card p-5 space-y-3 border-[#3B82F6]/40">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#93C5FD]">
                Mock Preview Mode Active
              </span>
              <span className="rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/40 px-2 py-0.5 text-[11px] font-semibold text-[#93C5FD]">
                VITE_USE_MOCK=true
              </span>
            </div>
            <p className="text-xs font-medium text-[#CBD5E1] leading-relaxed">
              Use <code className="text-white font-semibold">STN-CENTRAL-01</code> /{' '}
              <code className="text-white font-semibold">sentinel123</code> to preview
              the dashboard, or <code className="text-white font-semibold">STN-LOCKED</code>{' '}
              to test the single-session lock error.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyDemoPreset('STN-CENTRAL-01', 'sentinel123')}
                className="rounded-lg border border-[#3B82F6]/50 bg-[#3B82F6]/15 px-3 py-1.5 text-xs font-semibold text-[#93C5FD] hover:bg-[#3B82F6]/25 hover:text-white transition-colors cursor-pointer"
              >
                Fill Central Station
              </button>
              <button
                type="button"
                onClick={() => applyDemoPreset('STN-LOCKED', 'sentinel123')}
                className="rounded-lg border border-[#F59E0B]/50 bg-[#F59E0B]/15 px-3 py-1.5 text-xs font-semibold text-[#FDE68A] hover:bg-[#F59E0B]/25 transition-colors cursor-pointer"
              >
                Test Session Lock (409)
              </button>
            </div>
          </aside>
        )}
      </div>
    </main>
  );
}
