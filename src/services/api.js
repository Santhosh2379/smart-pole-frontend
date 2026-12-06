/**
 * Axios API client and service methods wired to the live Render backend.
 * Includes Bearer token injection and global 401/409 single-session enforcement.
 */

import axios from 'axios';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api';
import { STORAGE_KEYS, THRESHOLDS } from '../config/constants';
import { normalizeEmergency } from '../utils/url';

let onSessionExpiredCallback = null;

export function registerSessionExpiredHandler(handler) {
  onSessionExpiredCallback = handler;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: THRESHOLDS.API_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach auth token to protected calls
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: detect 401 (expired) or 409 (replaced on another device)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isLoginRequest = requestUrl.includes(API_ENDPOINTS.LOGIN);

    if (!isLoginRequest && (status === 401 || status === 409)) {
      const serverMessage = error?.response?.data?.message;
      const reason =
        serverMessage ||
        (status === 409
          ? 'Your station session was replaced on another device.'
          : 'Your session has expired. Please sign in again.');
      if (typeof onSessionExpiredCallback === 'function') {
        onSessionExpiredCallback(reason);
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Releases the active session via navigator.sendBeacon on pagehide / beforeunload.
 */
export function sendSessionReleaseBeacon() {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  if (!token || typeof navigator?.sendBeacon !== 'function') return;

  const url = `${API_BASE_URL}${API_ENDPOINTS.RELEASE}`;
  const blob = new Blob([JSON.stringify({ token })], {
    type: 'application/json',
  });
  navigator.sendBeacon(url, blob);
}

export const apiService = {
  async login(credentials) {
    const { data } = await axios.post(
      `${API_BASE_URL}${API_ENDPOINTS.LOGIN}`,
      credentials,
      {
        timeout: THRESHOLDS.API_TIMEOUT_MS,
        headers: { 'Content-Type': 'application/json' },
      }
    );
    return data;
  },

  async logout() {
    try {
      await apiClient.post(API_ENDPOINTS.LOGOUT);
    } catch {
      // Proceed with local cleanup even if backend is unreachable during logout
    }
    return { ok: true };
  },

  async heartbeat() {
    const { data } = await apiClient.post(API_ENDPOINTS.HEARTBEAT);
    return data;
  },

  async checkHealth() {
    const startedAt = performance.now();
    const { data } = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.HEALTH}`, {
      timeout: 8000,
    });
    return {
      ...data,
      latencyMs: Math.round(performance.now() - startedAt),
    };
  },

  async getStats() {
    const { data } = await apiClient.get(API_ENDPOINTS.STATS);
    return data;
  },

  async getDevices() {
    const { data } = await apiClient.get(API_ENDPOINTS.DEVICES);
    return Array.isArray(data) ? data : data?.devices || [];
  },

  async getEmergencies(params = {}) {
    const { data } = await apiClient.get(API_ENDPOINTS.EMERGENCIES, { params });
    if (Array.isArray(data)) {
      return data.map(normalizeEmergency);
    }
    return {
      ...data,
      items: Array.isArray(data?.items)
        ? data.items.map(normalizeEmergency)
        : [],
    };
  },

  async getLatestEmergency() {
    const { data } = await apiClient.get(API_ENDPOINTS.LATEST_EMERGENCY);
    return data ? normalizeEmergency(data) : null;
  },

  async resolveEmergency(id) {
    const { data } = await apiClient.patch(API_ENDPOINTS.RESOLVE(id));
    return data ? normalizeEmergency(data) : data;
  },

  async deleteEmergency(id) {
    const { data } = await apiClient.delete(API_ENDPOINTS.DELETE(id));
    return data;
  },
};
