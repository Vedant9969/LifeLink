const express = require('express');
const router = express.Router();
const volunteerController = require('./volunteer.controller');
const {
  validateProfileInput,
  validateAvailabilityInput,
  validateProximityQuery,
  validateIdParam
} = require('./volunteer.validation');
const { authenticate } = require('../../middlewares/auth.middleware');

// All volunteer endpoints require authenticated session
router.use(authenticate);

// Profile and availability endpoints
router.get('/me', volunteerController.getOwnProfile);
router.post('/profile', validateProfileInput, volunteerController.createOwnProfile);
router.put('/me', validateProfileInput, volunteerController.updateOwnProfile);
router.patch('/availability', validateAvailabilityInput, volunteerController.updateAvailability);

// Search and matching endpoints
router.get('/nearby', validateProximityQuery, volunteerController.getNearby);
router.get('/match/:reliefRequestId', volunteerController.matchForRelief);

// Directory and details endpoints
router.get('/:id', validateIdParam, volunteerController.getById);
router.get('/', volunteerController.getAll);

module.exports = router;
