const express = require('express');
const router = express.Router();
const reliefCenterController = require('./reliefCenter.controller');
const {
  validateCreateReliefCenter,
  validateUpdateReliefCenter,
  validateCapacityUpdate,
  validateNearbyQuery,
  validateIdParam
} = require('./reliefCenter.validation');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/rbac.middleware');
const { ROLES } = require('../../constants');

// All relief center routes require authentication
router.use(authenticate);

// Proximity search (must come before /:id)
router.get('/nearby', validateNearbyQuery, reliefCenterController.getNearbyReliefCenters);

// List all relief centers
router.get('/', reliefCenterController.getReliefCenters);

// Register a new relief center (Admin, NGO)
router.post(
  '/',
  authorizeRoles(ROLES.ADMIN, ROLES.NGO),
  validateCreateReliefCenter,
  reliefCenterController.createReliefCenter
);

// Get details for a specific center
router.get('/:id', validateIdParam, reliefCenterController.getReliefCenterById);

// Update general relief center metadata
router.put(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.NGO),
  validateIdParam,
  validateUpdateReliefCenter,
  reliefCenterController.updateReliefCenter
);

// Update capacity / current occupancy
router.patch(
  '/:id/capacity',
  authorizeRoles(ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL),
  validateIdParam,
  validateCapacityUpdate,
  reliefCenterController.updateCapacity
);

// Deactivate relief center
router.delete(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.NGO),
  validateIdParam,
  reliefCenterController.deleteReliefCenter
);

module.exports = router;
