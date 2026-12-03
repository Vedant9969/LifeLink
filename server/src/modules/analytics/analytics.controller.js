const analyticsService = require('./analytics.service');
const { successResponse, errorResponse } = require('../../utils/apiResponse');
const logger = require('../../config/logger');

const getDashboardSummary = async (req, res) => {
  try {
    const data = await analyticsService.getDashboardSummary();
    return successResponse(res, {
      statusCode: 200,
      message: 'Command center dashboard summary retrieved successfully',
      data
    });
  } catch (error) {
    logger.error(`Error in getDashboardSummary: ${error.message}`);
    return errorResponse(res, {
      statusCode: 500,
      code: 'ANALYTICS_SUMMARY_ERROR',
      message: 'Failed to retrieve dashboard summary telemetry'
    });
  }
};

const getEmergencyAnalytics = async (req, res) => {
  try {
    const data = await analyticsService.getEmergencyAnalytics(req.query);
    return successResponse(res, {
      statusCode: 200,
      message: 'Emergency incident analytics retrieved successfully',
      data
    });
  } catch (error) {
    logger.error(`Error in getEmergencyAnalytics: ${error.message}`);
    return errorResponse(res, {
      statusCode: 500,
      code: 'ANALYTICS_EMERGENCY_ERROR',
      message: 'Failed to retrieve emergency incident analytics'
    });
  }
};

const getReliefRequestAnalytics = async (req, res) => {
  try {
    const data = await analyticsService.getReliefRequestAnalytics(req.query);
    return successResponse(res, {
      statusCode: 200,
      message: 'Relief request workload analytics retrieved successfully',
      data
    });
  } catch (error) {
    logger.error(`Error in getReliefRequestAnalytics: ${error.message}`);
    return errorResponse(res, {
      statusCode: 500,
      code: 'ANALYTICS_RELIEF_ERROR',
      message: 'Failed to retrieve relief request analytics'
    });
  }
};

const getVolunteerAnalytics = async (req, res) => {
  try {
    const data = await analyticsService.getVolunteerAnalytics();
    return successResponse(res, {
      statusCode: 200,
      message: 'Volunteer availability and skill telemetry retrieved successfully',
      data
    });
  } catch (error) {
    logger.error(`Error in getVolunteerAnalytics: ${error.message}`);
    return errorResponse(res, {
      statusCode: 500,
      code: 'ANALYTICS_VOLUNTEER_ERROR',
      message: 'Failed to retrieve volunteer analytics'
    });
  }
};

const getResourceAnalytics = async (req, res) => {
  try {
    const data = await analyticsService.getResourceAnalytics();
    return successResponse(res, {
      statusCode: 200,
      message: 'Resource stock and low-stock telemetry retrieved successfully',
      data
    });
  } catch (error) {
    logger.error(`Error in getResourceAnalytics: ${error.message}`);
    return errorResponse(res, {
      statusCode: 500,
      code: 'ANALYTICS_RESOURCE_ERROR',
      message: 'Failed to retrieve resource analytics'
    });
  }
};

const getReliefCenterAnalytics = async (req, res) => {
  try {
    const data = await analyticsService.getReliefCenterAnalytics();
    return successResponse(res, {
      statusCode: 200,
      message: 'Relief facility occupancy telemetry retrieved successfully',
      data
    });
  } catch (error) {
    logger.error(`Error in getReliefCenterAnalytics: ${error.message}`);
    return errorResponse(res, {
      statusCode: 500,
      code: 'ANALYTICS_RELIEF_CENTER_ERROR',
      message: 'Failed to retrieve relief center analytics'
    });
  }
};

const getActivityTimeline = async (req, res) => {
  try {
    const data = await analyticsService.getActivityTimeline(req.query);
    return successResponse(res, {
      statusCode: 200,
      message: 'Operational activity timeline retrieved successfully',
      data
    });
  } catch (error) {
    logger.error(`Error in getActivityTimeline: ${error.message}`);
    return errorResponse(res, {
      statusCode: 500,
      code: 'ANALYTICS_ACTIVITY_ERROR',
      message: 'Failed to retrieve operational activity timeline'
    });
  }
};

const getMapEntities = async (req, res) => {
  try {
    const data = await analyticsService.getMapEntities(req.query);
    return successResponse(res, {
      statusCode: 200,
      message: 'Command center geospatial entities retrieved successfully',
      data
    });
  } catch (error) {
    logger.error(`Error in getMapEntities: ${error.message}`);
    return errorResponse(res, {
      statusCode: 500,
      code: 'ANALYTICS_MAP_ERROR',
      message: 'Failed to retrieve geospatial map entities'
    });
  }
};

module.exports = {
  getDashboardSummary,
  getEmergencyAnalytics,
  getReliefRequestAnalytics,
  getVolunteerAnalytics,
  getResourceAnalytics,
  getReliefCenterAnalytics,
  getActivityTimeline,
  getMapEntities
};
