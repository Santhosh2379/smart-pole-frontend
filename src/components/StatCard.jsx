import { useEffect, useRef, useState } from 'react';

function useAnimatedNumber(targetValue, durationMs = 280) {
  const numericTarget = Number.isFinite(Number(targetValue)) ? Number(targetValue) : 0;
  const [displayValue, setDisplayValue] = useState(numericTarget);
  const currentRef = useRef(numericTarget);

  useEffect(() => {
    const startValue = currentRef.current;
    if (startValue === numericTarget) return undefined;

    const startTime = performance.now();
    let frameId = null;

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startValue + (numericTarget - startValue) * eased);
      currentRef.current = nextVal;
      setDisplayValue(nextVal);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [numericTarget, durationMs]);

  return displayValue;
}

const ACCENT_MAP = {
  blue: {
    iconBg: 'bg-[#3B82F6]/15 border-[#3B82F6]/40 text-[#93C5FD]',
    valueColor: 'text-white',
    borderGlow: 'hover:border-[#3B82F6]/70',
  },
  red: {
    iconBg: 'bg-[#EF4444]/15 border-[#EF4444]/50 text-[#FCA5A5]',
    valueColor: 'text-[#FCA5A5]',
    borderGlow: 'border-[#EF4444]/65 shadow-[0_0_24px_rgba(239,68,68,0.18)]',
  },
  green: {
    iconBg: 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#86EFAC]',
    valueColor: 'text-white',
    borderGlow: 'hover:border-[#22C55E]/60',
  },
  amber: {
    iconBg: 'bg-[#F59E0B]/15 border-[#F59E0B]/40 text-[#FDE68A]',
    valueColor: 'text-white',
    borderGlow: 'hover:border-[#F59E0B]/60',
  },
};

export function StatCard({
  label,
  value,
  denominator,
  subtitle,
  icon: Icon,
  accent = 'blue',
  pulseWhenActive = false,
  onClick,
  actionHint,
}) {
  const animatedVal = useAnimatedNumber(value);
  const animatedDenom = useAnimatedNumber(denominator ?? 0);
  const isUrgent = pulseWhenActive && Number(value) > 0;
  const palette = ACCENT_MAP[isUrgent ? 'red' : accent] || ACCENT_MAP.blue;

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`cmd-card p-6 text-left w-full flex flex-col justify-between gap-4 transition-all duration-200 ${
        isUrgent
          ? `${palette.borderGlow} ring-1 ring-[#EF4444]/40`
          : palette.borderGlow
      } ${onClick ? 'cursor-pointer cmd-card-interactive' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#CBD5E1]">
          {label}
        </span>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${palette.iconBg} ${
            isUrgent ? 'animate-pulse' : ''
          }`}
        >
          {Icon && <Icon className="h-5 w-5" aria-hidden="true" />}
        </div>
      </div>

      <div className="flex items-baseline gap-2">
        <span
          className={`font-heading text-[40px] font-bold leading-none tracking-tight ${palette.valueColor}`}
        >
          {animatedVal}
        </span>
        {denominator !== undefined && (
          <span className="font-heading text-2xl font-bold text-[#CBD5E1]">
            / {animatedDenom}
          </span>
        )}
        {isUrgent && (
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#EF4444]/20 border border-[#EF4444]/60 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-[#FCA5A5]">
            <span className="h-2 w-2 rounded-full bg-[#EF4444] animate-ping" />
            Active
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#CBD5E1]">
        <span>{subtitle}</span>
        {actionHint && (
          <span className="text-[#93C5FD] font-semibold">{actionHint}</span>
        )}
      </div>
    </Wrapper>
  );
}
