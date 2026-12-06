/**
 * GPU-friendly fixed red pulsing border & edge vignette overlay for active 30s alerts.
 * Animates only opacity (<= 2 pulses/sec) and falls back to a static red border
 * under @media (prefers-reduced-motion: reduce).
 */
export function AlertOverlay({ active }) {
  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="alert-screen-overlay fixed inset-0 z-30 pointer-events-none"
    />
  );
}
