const express = require('express');
const router = express.Router();
const resourceController = require('./resource.controller');
const {
  validateCreateResource,
  validateUpdateResource,
  validateStockUpdate,
  validateAllocateResource,
  validateUpdateAllocationStatus,
  validateNearbyQuery,
  validateIdParam
} = require('./resource.validation');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/rbac.middleware');
const { ROLES } = require('../../constants');

// All resource routes require authentication
router.use(authenticate);

// Proximity search (must come before /:id)
router.get('/nearby', validateNearbyQuery, resourceController.getNearbyResources);

// Resource Allocation routes (must come before /:id)
router.post(
  '/allocate',
  authorizeRoles(ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL),
  validateAllocateResource,
  resourceController.allocateResource
);

router.patch(
  '/allocations/:id/status',
  validateUpdateAllocationStatus,
  resourceController.updateAllocationStatus
);

router.get('/allocations/request/:requestId', resourceController.getAllocationsByRequest);

// List all resources
router.get('/', resourceController.getResources);

// Register a new resource item
router.post(
  '/',
  authorizeRoles(ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL),
  validateCreateResource,
  resourceController.createResource
);

// Get resource details by ID
router.get('/:id', validateIdParam, resourceController.getResourceById);

// Update resource metadata
router.put(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL),
  validateIdParam,
  validateUpdateResource,
  resourceController.updateResource
);

// Atomic stock update (add, reserve, release, distribute, adjust)
router.patch(
  '/:id/stock',
  authorizeRoles(ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL),
  validateIdParam,
  validateStockUpdate,
  resourceController.updateStock
);

// Deactivate resource
router.delete(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL),
  validateIdParam,
  resourceController.deleteResource
);

module.exports = router;
