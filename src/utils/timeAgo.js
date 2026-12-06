/**
 * Relative time and live elapsed counter helpers.
 */

export function getSecondsSince(isoString, nowMs = Date.now()) {
  if (!isoString) return Infinity;
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return Infinity;
  return Math.max(0, Math.floor((nowMs - ts) / 1000));
}

export function formatElapsed(isoString, nowMs = Date.now()) {
  const totalSeconds = getSecondsSince(isoString, nowMs);
  if (!Number.isFinite(totalSeconds)) return 'Unknown';

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;
  if (minutes > 0) return `${minutes}m ${seconds.toString().padStart(2, '0')}s`;
  return `${seconds}s`;
}

export function timeAgo(isoString, nowMs = Date.now()) {
  const seconds = getSecondsSince(isoString, nowMs);
  if (!Number.isFinite(seconds)) return 'Never';
  if (seconds < 5) return 'Just now';
  if (seconds < 60) return `${seconds}s ago`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
