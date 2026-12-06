/**
 * Application-wide timing, threshold, and storage configuration constants.
 */

export const POLLING_INTERVALS = {
  EMERGENCIES_MS: 5000, // Fallback polling interval when Socket.IO is disconnected/connecting
  HEARTBEAT_MS: 15000, // Session keep-alive interval (backend expires >45s)
  HEALTH_CHECK_MS: 10000, // Steady-state backend health ping interval
  HEALTH_WARMUP_RETRY_MS: 4000, // Fast retry while Render wakes from cold start
  DEVICES_MS: 10000, // Steady-state device connectivity refresh interval
  ELAPSED_TICK_MS: 1000, // Live clock & elapsed timer tick
};

export const THRESHOLDS = {
  COLD_START_GRACE_MS: 60000, // Render cold-start grace window before marking backend offline
  BACKEND_SLOW_MS: 1800, // Health response latency above this marks backend as "Slow"
  API_TIMEOUT_MS: 15000,
  DEFAULT_ALERT_DURATION_SECONDS:
    Number(import.meta.env.VITE_ALERT_DURATION_SECONDS) || 30,
};

export const STORAGE_KEYS = {
  TOKEN: 'sentinel_pole_token',
  STATION: 'sentinel_pole_station',
  ALERT_DURATION: 'sentinel_pole_alert_duration_seconds',
  MUTED: 'sentinel_pole_sound_muted',
  SESSION_NOTICE: 'sentinel_pole_session_notice',
};

export const HISTORY_PAGE_SIZE = 10;

export const PROJECT_INFO = {
  NAME: 'SENTINEL POLE',
  TAGLINE: 'Smart Emergency Response',
};
