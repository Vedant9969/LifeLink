const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../modules/auth/user.model');
const logger = require('./logger');
const { SOCKET_EVENTS, ROLES } = require('../constants');

let io = null;

const initSocket = (httpServer) => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

  io = new Server(httpServer, {
    cors: {
      origin: clientUrl,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true
    },
    pingTimeout: 60000,
    pingInterval: 25000
  });

  // Socket Authentication Middleware
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization &&
          socket.handshake.headers.authorization.startsWith('Bearer ') &&
          socket.handshake.headers.authorization.split(' ')[1]);

      if (!token) {
        // Allow unauthenticated guest connections to public_room only
        socket.user = null;
        return next();
      }

      const secret = process.env.JWT_SECRET || 'lifelink_cloud_computing_super_secret_jwt_key_2024';
      const decoded = jwt.verify(token, secret);

      const user = await User.findById(decoded.id).select('-password');
      if (!user || !user.isActive) {
        return next(new Error('Authentication error: User invalid or account deactivated'));
      }

      socket.user = user;
      next();
    } catch (err) {
      logger.warn(`Socket authentication error for socket ${socket.id}: ${err.message}`);
      return next(new Error('Authentication error: Invalid or expired token'));
    }
  });

  io.on(SOCKET_EVENTS.CONNECT, (socket) => {
    const userName = socket.user ? socket.user.name : 'Anonymous Guest';
    const userRole = socket.user ? socket.user.role : 'unauthenticated';
    logger.info(`Socket connected: ${socket.id} (${userName}, role: ${userRole})`);

    // Automatic server-side room membership
    socket.join('public_room');

    if (socket.user) {
      const userId = socket.user._id.toString();
      const role = socket.user.role;

      // Private mailbox room
      socket.join(`user_${userId}`);

      // Role-based rooms
      if (role === ROLES.ADMIN) {
        socket.join('admin_room');
        socket.join('coordinator_room');
      } else if (role === ROLES.NGO) {
        socket.join('coordinator_room');
        socket.join(`ngo_${userId}`);
      } else if (role === ROLES.HOSPITAL) {
        socket.join('coordinator_room');
        socket.join(`hospital_${userId}`);
      } else if (role === ROLES.VOLUNTEER) {
        socket.join('volunteer_room');
        socket.join(`volunteer_${userId}`);
      } else if (role === ROLES.VICTIM) {
        socket.join('victim_room');
      }
    }

    // Secure join_room event handler (verifies permissions before joining)
    socket.on(SOCKET_EVENTS.JOIN_ROOM, (roomName) => {
      if (!socket.user) {
        socket.emit('error', { message: 'Authentication required to join specialized rooms' });
        return;
      }

      // Block unauthorized clients from joining admin_room
      if (roomName === 'admin_room' && socket.user.role !== ROLES.ADMIN) {
        logger.warn(`Forbidden room join attempt: user ${socket.user._id} tried to join admin_room`);
        socket.emit('error', { message: 'Forbidden: Admin authorization required' });
        return;
      }

      // Block unauthorized clients from joining coordinator_room
      if (
        roomName === 'coordinator_room' &&
        ![ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL].includes(socket.user.role)
      ) {
        logger.warn(`Forbidden room join attempt: user ${socket.user._id} tried to join coordinator_room`);
        socket.emit('error', { message: 'Forbidden: Coordinator authorization required' });
        return;
      }

      // Block client from impersonating another user's personal room
      if (roomName.startsWith('user_') && roomName !== `user_${socket.user._id}`) {
        logger.warn(`Forbidden room join attempt: user ${socket.user._id} tried to join ${roomName}`);
        socket.emit('error', { message: 'Forbidden: Cannot join another user private room' });
        return;
      }

      socket.join(roomName);
      logger.debug(`Socket ${socket.id} joined room: ${roomName}`);
      socket.emit('room_joined', { room: roomName, timestamp: new Date().toISOString() });
    });

    // Leave room event
    socket.on(SOCKET_EVENTS.LEAVE_ROOM, (roomName) => {
      socket.leave(roomName);
      logger.debug(`Socket ${socket.id} left room: ${roomName}`);
    });

    socket.on(SOCKET_EVENTS.DISCONNECT, (reason) => {
      logger.info(`Socket disconnected: ${socket.id}, reason: ${reason}`);
    });
  });

  logger.info('Socket.IO real-time coordination engine initialized with JWT authentication & room guards');
  return io;
};

const getIO = () => {
  return io;
};

const emitToRoom = (roomName, eventName, data) => {
  try {
    if (io) {
      io.to(roomName).emit(eventName, data);
      logger.debug(`Socket event emitted to room [${roomName}]: ${eventName}`);
    }
  } catch (err) {
    logger.debug(`Socket emitToRoom skipped: ${err.message}`);
  }
};

const emitToUser = (userId, eventName, data) => {
  if (!userId) return;
  emitToRoom(`user_${userId}`, eventName, data);
};

module.exports = {
  initSocket,
  getIO,
  emitToRoom,
  emitToUser
};
