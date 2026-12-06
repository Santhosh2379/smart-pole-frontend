/**
 * Axios API client and service methods with global Bearer token injection
 * and automatic 401/409 session-invalidation handling.
 */

import axios from 'axios';
import { API_BASE_URL, API_ENDPOINTS, USE_MOCK } from '../config/api';
import { STORAGE_KEYS, THRESHOLDS } from '../config/constants';
import { mockApi } from './mockService';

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

// Request interceptor: attach auth token to every protected call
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

// Response interceptor: detect 401 (expired) or 409 (taken over by another device) on protected calls
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isLoginRequest = requestUrl.includes(API_ENDPOINTS.LOGIN);

    if (!isLoginRequest && (status === 401 || status === 409)) {
      const reason =
        status === 409
          ? 'Your station session was taken over or conflicted with another device.'
          : 'Your session has expired. Please sign in again.';
      if (typeof onSessionExpiredCallback === 'function') {
        onSessionExpiredCallback(reason);
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Releases the active session via navigator.sendBeacon during tab/window unload.
 */
export function sendSessionReleaseBeacon() {
  if (USE_MOCK) return;
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  if (!token || typeof navigator?.sendBeacon !== 'function') return;

  const url = `${API_BASE_URL}${API_ENDPOINTS.LOGOUT}`;
  const payload = JSON.stringify({ token, reason: 'tab_closed' });
  const blob = new Blob([payload], { type: 'application/json' });
  navigator.sendBeacon(url, blob);
}

export const apiService = {
  async login(credentials) {
    if (USE_MOCK) return mockApi.login(credentials);
    const { data } = await apiClient.post(API_ENDPOINTS.LOGIN, credentials);
    return data;
  },

  async logout() {
    if (USE_MOCK) return mockApi.logout();
    try {
      await apiClient.post(API_ENDPOINTS.LOGOUT);
    } catch {
      // Proceed with local cleanup even if backend is unreachable during logout
    }
    return { ok: true };
  },

  async heartbeat() {
    if (USE_MOCK) return mockApi.heartbeat();
    const { data } = await apiClient.post(API_ENDPOINTS.HEARTBEAT);
    return data;
  },

  async checkHealth() {
    const startedAt = performance.now();
    if (USE_MOCK) {
      const res = await mockApi.health();
      return { ...res, latencyMs: Math.round(performance.now() - startedAt) };
    }
    const { data } = await apiClient.get(API_ENDPOINTS.HEALTH, {
      timeout: 5000,
    });
    return {
      ...data,
      latencyMs: Math.round(performance.now() - startedAt),
    };
  },

  async getStats() {
    if (USE_MOCK) return mockApi.getStats();
    const { data } = await apiClient.get(API_ENDPOINTS.STATS);
    return data;
  },

  async getDevices() {
    if (USE_MOCK) return mockApi.getDevices();
    const { data } = await apiClient.get(API_ENDPOINTS.DEVICES);
    return Array.isArray(data) ? data : data?.devices || [];
  },

  async getEmergencies(params = {}) {
    if (USE_MOCK) return mockApi.getEmergencies(params);
    const { data } = await apiClient.get(API_ENDPOINTS.EMERGENCIES, { params });
    return data;
  },

  async resolveEmergency(id) {
    if (USE_MOCK) return mockApi.resolveEmergency(id);
    const { data } = await apiClient.post(API_ENDPOINTS.RESOLVE(id));
    return data;
  },

  async deleteEmergency(id) {
    if (USE_MOCK) return mockApi.deleteEmergency(id);
    const { data } = await apiClient.delete(API_ENDPOINTS.DELETE(id));
    return data;
  },
};
