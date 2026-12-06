/**
 * Socket.IO client wrapper for real-time emergency & device push events.
 * Automatically disabled in mock mode or when VITE_ENABLE_SOCKET=false,
 * allowing hooks to fall back cleanly to 5-second polling.
 */

import { io } from 'socket.io-client';
import { ENABLE_SOCKET, SOCKET_URL, USE_MOCK } from '../config/api';

let socketInstance = null;

export function connectSocket(token) {
  if (USE_MOCK || !ENABLE_SOCKET || !token) return null;
  if (socketInstance) return socketInstance;

  socketInstance = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  return socketInstance;
}

export function getSocket() {
  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
