const express = require('express');
const router = express.Router();
const analyticsController = require('./analytics.controller');
const { validateDateRange, validatePagination } = require('./analytics.validation');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/rbac.middleware');
const { ROLES } = require('../../constants');

// All analytics routes require authentication
router.use(authenticate);

// Restricted to authorized operational roles (victim is blocked with 403)
router.use(authorizeRoles(ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL, ROLES.VOLUNTEER));

// Top-Level Command Center Dashboard KPIs
router.get('/dashboard', analyticsController.getDashboardSummary);

// Domain Specific Analytics
router.get('/emergencies', validateDateRange, analyticsController.getEmergencyAnalytics);
router.get('/relief-requests', validateDateRange, analyticsController.getReliefRequestAnalytics);
router.get('/volunteers', analyticsController.getVolunteerAnalytics);
router.get('/resources', analyticsController.getResourceAnalytics);
router.get('/relief-centers', analyticsController.getReliefCenterAnalytics);

// Unified Operational Activity Timeline
router.get('/activity', validatePagination, analyticsController.getActivityTimeline);

// Geospatial Map Entities
router.get('/map-entities', analyticsController.getMapEntities);

module.exports = router;
