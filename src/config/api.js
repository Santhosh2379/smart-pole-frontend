/**
 * Centralized API & Socket.IO Configuration
 * -----------------------------------------
 * Matches the live Render Smart Pole backend contract.
 */

const rawBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || 'https://smart-pole-backend-1.onrender.com'
).replace(/\/+$/, '');

// Enforce HTTPS for non-local production hosts
export const API_BASE_URL =
  rawBaseUrl.startsWith('http://') &&
  !rawBaseUrl.includes('localhost') &&
  !rawBaseUrl.includes('127.0.0.1')
    ? rawBaseUrl.replace(/^http:\/\//, 'https://')
    : rawBaseUrl;

export const SOCKET_NAMESPACE_URL = `${API_BASE_URL}/dashboard`;

const resolveTemplate = (template, id) =>
  template.replace(':id', encodeURIComponent(String(id)));

export const API_ENDPOINTS = {
  HEALTH: '/api/health',
  LOGIN: '/api/auth/login',
  HEARTBEAT: '/api/auth/heartbeat',
  LOGOUT: '/api/auth/logout',
  RELEASE: '/api/auth/release',
  EMERGENCIES: '/api/emergencies',
  LATEST_EMERGENCY: '/api/emergencies/latest',
  RESOLVE: (id) => resolveTemplate('/api/emergencies/:id/resolve', id),
  DELETE: (id) => resolveTemplate('/api/emergencies/:id', id),
  STATS: '/api/stats',
  DEVICES: '/api/devices',
};

export const SOCKET_EVENTS = {
  NEW_EMERGENCY: 'emergency:new',
  EMERGENCY_RESOLVED: 'emergency:resolved',
  EMERGENCY_DELETED: 'emergency:deleted',
  STATS_UPDATE: 'stats:update',
};
