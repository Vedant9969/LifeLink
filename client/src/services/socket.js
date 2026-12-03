import { io } from 'socket.io-client';

let socketInstance = null;

/**
 * Get current backend server URL for Socket connection
 */
const getSocketUrl = () => {
  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
  // Strip '/api/v1' suffix to connect directly to the Socket.IO HTTP server
  return apiUrl.replace(/\/api\/v1\/?$/, '');
};

/**
 * Initialize or retrieve existing Socket.IO client instance
 */
export const initSocket = (token = null) => {
  if (socketInstance) {
    if (token && socketInstance.auth?.token !== token) {
      socketInstance.auth = { token };
      socketInstance.disconnect().connect();
    }
    return socketInstance;
  }

  const authToken = token || localStorage.getItem('lifelink_token');
  const socketUrl = getSocketUrl();

  socketInstance = io(socketUrl, {
    auth: authToken ? { token: authToken } : {},
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10000,
  });

  return socketInstance;
};

/**
 * Get active socket instance
 */
export const getSocket = () => {
  if (!socketInstance) {
    return initSocket();
  }
  return socketInstance;
};

/**
 * Disconnect and destroy socket instance (e.g. on user logout)
 */
export const disconnectSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
};

/**
 * Join a room explicitly
 */
export const joinRoom = (roomName) => {
  const socket = getSocket();
  if (socket && roomName) {
    socket.emit('join_room', roomName);
  }
};

/**
 * Leave a room
 */
export const leaveRoom = (roomName) => {
  const socket = getSocket();
  if (socket && roomName) {
    socket.emit('leave_room', roomName);
  }
};

/**
 * Subscribe to an event
 */
export const onEvent = (eventName, callback) => {
  const socket = getSocket();
  if (socket && eventName && typeof callback === 'function') {
    socket.on(eventName, callback);
  }
};

/**
 * Unsubscribe from an event
 */
export const offEvent = (eventName, callback) => {
  const socket = getSocket();
  if (socket && eventName) {
    if (callback) {
      socket.off(eventName, callback);
    } else {
      socket.off(eventName);
    }
  }
};

export default {
  initSocket,
  getSocket,
  disconnectSocket,
  joinRoom,
  leaveRoom,
  onEvent,
  offEvent,
};
