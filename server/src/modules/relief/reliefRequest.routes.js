const express = require('express');
const router = express.Router();
const reliefRequestController = require('./reliefRequest.controller');
const {
  validateCreateReliefRequest,
  validateUpdateReliefRequest,
  validateStatusUpdate
} = require('./reliefRequest.validation');
const { authenticate } = require('../../middlewares/auth.middleware');

// All relief request endpoints require authentication
router.use(authenticate);

// Collection routes
router.post('/', validateCreateReliefRequest, reliefRequestController.create);
router.get('/', reliefRequestController.getAll);
router.get('/my', reliefRequestController.getMy);

// Individual item routes
router.get('/:id', reliefRequestController.getById);
router.put('/:id', validateUpdateReliefRequest, reliefRequestController.update);
router.patch('/:id/status', validateStatusUpdate, reliefRequestController.updateStatus);
router.patch('/:id/assign', reliefRequestController.assignVolunteer);
router.patch('/:id/unassign', reliefRequestController.unassignVolunteer);
router.delete('/:id', reliefRequestController.deleteRecord);

module.exports = router;
