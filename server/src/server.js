require('dotenv').config();
const http = require('http');
const app = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const { initSocket } = require('./config/socket');
const logger = require('./config/logger');

const PORT = process.env.PORT || 5000;

// Create HTTP server
const httpServer = http.createServer(app);

// Initialize Socket.IO Real-Time Engine
const io = initSocket(httpServer);

// Attach io instance to express app for route-level broadcasting
app.set('io', io);

// Start server
const startServer = async () => {
  try {
    // Attempt database connection
    await connectDB();

    httpServer.listen(PORT, () => {
      logger.info(`==================================================`);
      logger.info(` LifeLink Server Started Successfully`);
      logger.info(` Port: ${PORT}`);
      logger.info(` Mode: ${process.env.NODE_ENV || 'development'}`);
      logger.info(` Health Probe: http://localhost:${PORT}/api/v1/health`);
      logger.info(`==================================================`);
    });
  } catch (error) {
    logger.error(`Fatal Server Startup Error: ${error.message}`);
    process.exit(1);
  }
};

// Graceful shutdown handling for cloud orchestrators
const gracefulShutdown = async (signal) => {
  logger.info(`Received ${signal}. Gracefully shutting down LifeLink server...`);
  await disconnectDB();
  httpServer.close(() => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

startServer();
