/**
 * Application-wide timing, threshold, and UI configuration constants.
 * Centralizes intervals and limits so behavior can be tuned without digging through components.
 */

export const POLLING_INTERVALS = {
  EMERGENCIES_MS: 5000, // Fallback polling interval when WebSocket/Socket.IO is unavailable
  HEARTBEAT_MS: 15000, // Session keep-alive interval
  HEALTH_CHECK_MS: 10000, // Backend health ping interval
  DEVICES_MS: 10000, // Device connectivity refresh interval
  ELAPSED_TICK_MS: 1000, // Live clock & elapsed timer tick
};

export const THRESHOLDS = {
  DEVICE_ONLINE_SECONDS: 30, // Device is ONLINE if last heartbeat was within 30s
  BACKEND_SLOW_MS: 1800, // Health response latency above this marks backend as "Slow"
  API_TIMEOUT_MS: 10000,
};

export const STORAGE_KEYS = {
  TOKEN: 'sentinel_pole_token',
  STATION: 'sentinel_pole_station',
  MUTED: 'sentinel_pole_sound_muted',
  SESSION_NOTICE: 'sentinel_pole_session_notice',
};

export const HISTORY_PAGE_SIZE = 10;

export const PROJECT_INFO = {
  NAME: 'SENTINEL POLE',
  TAGLINE: 'Smart Emergency Response',
};
