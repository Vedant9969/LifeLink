
const mongoose = require('mongoose');
const logger = require('./logger');

let memoryServer = null;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/lifelink';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2000,
      autoIndex: true
    });

    logger.info(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);

    mongoose.connection.on('error', (err) => {
      logger.error(`MongoDB connection error: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected. Check database connectivity.');
    });

    return conn;
  } catch (error) {
    // Never log the MongoDB URI because it may contain credentials.
    logger.warn(`Could not connect to MongoDB: ${error.message}`);

    // In development mode, automatically start embedded In-Memory MongoDB.
    if (process.env.NODE_ENV !== 'production') {
      try {
        logger.info('Starting embedded In-Memory MongoDB for development session...');

        const { MongoMemoryServer } = require('mongodb-memory-server');
        memoryServer = await MongoMemoryServer.create();

        const memUri = memoryServer.getUri();
        const conn = await mongoose.connect(memUri, {
          autoIndex: true
        });

        logger.info('Embedded In-Memory MongoDB connected successfully.');

        mongoose.connection.on('error', (err) => {
          logger.error(`In-Memory MongoDB connection error: ${err.message}`);
        });

        return conn;
      } catch (memErr) {
        logger.error(`Failed to initialize in-memory MongoDB fallback: ${memErr.message}`);
      }
    }

    // Do not allow the application to continue without a database.
    logger.error(`Initial MongoDB connection failed: ${error.message}`);
    throw error;
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();

  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

const getDBStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };

  return states[mongoose.connection.readyState] || 'unknown';
};

module.exports = {
  connectDB,
  disconnectDB,
  getDBStatus
};
