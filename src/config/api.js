/**
 * Centralized API Configuration
 * -----------------------------
 * Edit the endpoint paths below (or set matching VITE_*_ENDPOINT variables in .env)
 * to match your Render backend routes.
 *
 * Placeholders requested:
 *  - [LOGIN_ENDPOINT]
 *  - [LOGOUT_ENDPOINT]
 *  - [EMERGENCIES_ENDPOINT]
 *  - [RESOLVE_ENDPOINT]
 *  - [DELETE_ENDPOINT]
 *  - [STATS_ENDPOINT]
 *  - [DEVICES_ENDPOINT]
 *  - [HEARTBEAT_ENDPOINT]
 *  - [HEALTH_ENDPOINT]
 */

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'https://your-smart-pole-backend.onrender.com'
).replace(/\/+$/, '');

export const SOCKET_URL = (
  import.meta.env.VITE_SOCKET_URL || API_BASE_URL
).replace(/\/+$/, '');

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
export const ENABLE_SOCKET = import.meta.env.VITE_ENABLE_SOCKET !== 'false';

const resolveTemplate = (template, id) =>
  template.replace(':id', encodeURIComponent(String(id)));

export const API_ENDPOINTS = {
  // [LOGIN_ENDPOINT] - POST { stationId, password } -> { token, station }
  LOGIN: import.meta.env.VITE_LOGIN_ENDPOINT || '/api/auth/login',

  // [LOGOUT_ENDPOINT] - POST (also called via navigator.sendBeacon on tab close)
  LOGOUT: import.meta.env.VITE_LOGOUT_ENDPOINT || '/api/auth/logout',

  // [HEARTBEAT_ENDPOINT] - POST (keeps single-session lock alive every 15s)
  HEARTBEAT: import.meta.env.VITE_HEARTBEAT_ENDPOINT || '/api/auth/heartbeat',

  // [EMERGENCIES_ENDPOINT] - GET (supports ?status=active|resolved|all&search=...&from=...&to=...&sort=newest|oldest&page=1&limit=10)
  EMERGENCIES: import.meta.env.VITE_EMERGENCIES_ENDPOINT || '/api/emergencies',

  // [RESOLVE_ENDPOINT] - POST or PATCH or DELETE (marks resolved, increments persistent counter, permanently deletes record)
  RESOLVE: (id) =>
    resolveTemplate(
      import.meta.env.VITE_RESOLVE_ENDPOINT || '/api/emergencies/:id/resolve',
      id
    ),

  // [DELETE_ENDPOINT] - DELETE (permanently deletes a historical record without decrementing historical totals)
  DELETE: (id) =>
    resolveTemplate(
      import.meta.env.VITE_DELETE_ENDPOINT || '/api/emergencies/:id',
      id
    ),

  // [STATS_ENDPOINT] - GET -> { total, active, resolved, connectedDevices, totalDevices }
  STATS: import.meta.env.VITE_STATS_ENDPOINT || '/api/stats',

  // [DEVICES_ENDPOINT] - GET -> Device[] { id, name, type, poleId, status, lastSeen }
  DEVICES: import.meta.env.VITE_DEVICES_ENDPOINT || '/api/devices',

  // [HEALTH_ENDPOINT] - GET -> { status: 'ok', timestamp }
  HEALTH: import.meta.env.VITE_HEALTH_ENDPOINT || '/api/health',
};

export const SOCKET_EVENTS = {
  NEW_EMERGENCY: 'emergency:new',
  EMERGENCY_RESOLVED: 'emergency:resolved',
  EMERGENCY_DELETED: 'emergency:deleted',
  DEVICE_UPDATE: 'device:update',
  STATS_UPDATE: 'stats:update',
  SESSION_REVOKED: 'session:revoked',
};
