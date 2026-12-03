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
      logger.warn('MongoDB disconnected. Retrying connection...');
    });

    return conn;
  } catch (error) {
    logger.warn(`Could not connect to external MongoDB at ${uri}: ${error.message}`);

    // In development mode, automatically spin up embedded In-Memory MongoDB so platform runs out-of-the-box
    if (process.env.NODE_ENV !== 'production') {
      try {
        logger.info('Starting embedded In-Memory MongoDB for development session...');
        const { MongoMemoryServer } = require('mongodb-memory-server');
        memoryServer = await MongoMemoryServer.create();
        const memUri = memoryServer.getUri();
        const conn = await mongoose.connect(memUri, { autoIndex: true });
        logger.info(`Embedded In-Memory MongoDB connected successfully: ${memUri}`);

        mongoose.connection.on('error', (err) => {
          logger.error(`In-Memory MongoDB connection error: ${err.message}`);
        });

        return conn;
      } catch (memErr) {
        logger.error(`Failed to initialize in-memory MongoDB fallback: ${memErr.message}`);
      }
    }

    logger.error(`Initial MongoDB connection failed: ${error.message}`);
    logger.warn('LifeLink server is running, but database operations will fail until MongoDB is accessible.');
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
