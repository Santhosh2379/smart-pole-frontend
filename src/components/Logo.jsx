import { PROJECT_INFO } from '../config/constants';

/**
 * Original Sentinel Pole brand mark:
 * Combines a protective shield, a smart streetlight/pole silhouette,
 * and blue/red emergency radar waves.
 */
export function Logo({ variant = 'full', size = 'md', className = '' }) {
  const iconDimensions = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
  }[size] || 'w-10 h-10';

  const titleSize = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  }[size] || 'text-xl';

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDimensions} shrink-0 drop-shadow-[0_0_12px_rgba(59,130,246,0.35)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="sentinelShieldGrad" x1="12" y1="8" x2="52" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0A0F1C" />
          </linearGradient>
        </defs>
        {/* Outer Shield */}
        <path
          d="M32 6L52 13.5V30.5C52 43.8 43.4 53.8 32 58C20.6 53.8 12 43.8 12 30.5V13.5L32 6Z"
          fill="url(#sentinelShieldGrad)"
          stroke="#3B82F6"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Signal / Radar Waves */}
        <path
          d="M22.5 17.5C25.2 15.2 28.5 14 32 14C35.5 14 38.8 15.2 41.5 17.5"
          stroke="#3B82F6"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M25.8 21.3C27.6 19.9 29.7 19.2 32 19.2C34.3 19.2 36.4 19.9 38.2 21.3"
          stroke="#EF4444"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Smart Pole & Streetlight Arm */}
        <line
          x1="32"
          y1="27"
          x2="32"
          y2="49"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <line
          x1="24.5"
          y1="49"
          x2="39.5"
          y2="49"
          stroke="#3B82F6"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M32 32.5L40 29"
          stroke="#CBD5E1"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="40.5" cy="29" r="2" fill="#3B82F6" />
        {/* Emergency Beacon Top */}
        <circle
          cx="32"
          cy="25.5"
          r="3.2"
          fill="#EF4444"
          stroke="#FFFFFF"
          strokeWidth="1.4"
        />
      </svg>

      {variant === 'full' && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-display font-bold tracking-wider text-white ${titleSize}`}
          >
            {PROJECT_INFO.NAME}
          </span>
          <span className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#CBD5E1]">
            {PROJECT_INFO.TAGLINE}
          </span>
        </div>
      )}
    </div>
  );
}
