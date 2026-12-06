/**
 * Socket.IO client wrapper targeting the backend's /dashboard namespace.
 * Backend automatically joins the authenticated socket to the station's room (stationId).
 */

import { io } from 'socket.io-client';
import { SOCKET_NAMESPACE_URL } from '../config/api';

let socketInstance = null;

export function connectSocket(token) {
  if (!token) return null;
  if (socketInstance) return socketInstance;

  socketInstance = io(SOCKET_NAMESPACE_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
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
