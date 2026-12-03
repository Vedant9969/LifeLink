const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const logger = require('./config/logger');
const healthRoutes = require('./modules/health/health.routes');
const authRoutes = require('./modules/auth/auth.routes');
const emergencyRoutes = require('./modules/emergency/emergency.routes');
const reliefRoutes = require('./modules/relief/reliefRequest.routes');
const volunteerRoutes = require('./modules/volunteer/volunteer.routes');
const reliefCenterRoutes = require('./modules/reliefCenter/reliefCenter.routes');
const resourceRoutes = require('./modules/resource/resource.routes');
const notificationRoutes = require('./modules/notification/notification.routes');
const analyticsRoutes = require('./modules/analytics/analytics.routes');
const { notFoundHandler, globalErrorHandler } = require('./middlewares/error.middleware');
const { authLimiter, apiLimiter } = require('./middlewares/rateLimit.middleware');

const app = express();

// Security HTTP headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// CORS policy configuration supporting multi-origin cloud deployments
const getAllowedOrigins = () => {
  const origins = [];
  if (process.env.CLIENT_URL) origins.push(process.env.CLIENT_URL);
  if (process.env.CORS_ORIGIN) {
    process.env.CORS_ORIGIN.split(',').forEach((o) => origins.push(o.trim()));
  }
  if (origins.length === 0) {
    origins.push('http://localhost:5173', 'http://127.0.0.1:5173');
  }
  return origins;
};

app.use(cors({
  origin: (origin, callback) => {
    const allowed = getAllowedOrigins();
    if (!origin || allowed.includes(origin) || process.env.NODE_ENV !== 'production') {
      callback(null, true);
    } else {
      callback(new Error(`CORS policy rejection: Origin ${origin} is not authorized`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-key', 'x-test-rate-limit']
}));

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP request logger integration with Winston
const morganStream = {
  write: (message) => logger.info(message.trim())
};
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev', { stream: morganStream }));

// Apply rate limiters to sensitive endpoints
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/register', authLimiter);
app.use('/api/v1', apiLimiter);

// Mount Modular API Routes
app.use('/api/v1', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/emergencies', emergencyRoutes);
app.use('/api/v1/relief-requests', reliefRoutes);
app.use('/api/v1/volunteers', volunteerRoutes);
app.use('/api/v1/relief-centers', reliefCenterRoutes);
app.use('/api/v1/resources', resourceRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

// Root greeting endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'LifeLink API',
    tagline: 'Cloud-Based Real-Time Disaster Relief Coordination Platform',
    version: '1.0.0',
    status: 'online',
    healthCheck: '/api/v1/health'
  });
});

// Centralized 404 handler
app.use(notFoundHandler);

// Centralized global error handler
app.use(globalErrorHandler);

module.exports = app;
