const express = require('express');
const router = express.Router();
const { getDBStatus } = require('../../config/db');
const { successResponse } = require('../../utils/apiResponse');

/**
 * @route   GET /api/v1/health
 * @desc    Liveness probe for cloud load balancers & orchestrators
 * @access  Public
 */
router.get('/health', (req, res) => {
  const healthData = {
    service: 'LifeLink Disaster Relief API',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'development',
    system: {
      nodeVersion: process.version,
      memoryUsageMB: Math.round(process.memoryUsage().rss / 1024 / 1024)
    },
    cloud: {
      database: getDBStatus()
    }
  };

  return successResponse(res, {
    statusCode: 200,
    message: 'LifeLink service is online and healthy',
    data: healthData
  });
});

/**
 * @route   GET /api/v1/ready
 * @desc    Readiness probe (verifies database connectivity)
 * @access  Public
 */
router.get('/ready', (req, res) => {
  const dbStatus = getDBStatus();
  const isReady = dbStatus === 'connected';

  return successResponse(res, {
    statusCode: isReady ? 200 : 503,
    message: isReady ? 'Service is ready to handle disaster traffic' : 'Database connection pending',
    data: {
      ready: isReady,
      database: dbStatus
    }
  });
});

module.exports = router;
