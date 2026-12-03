const express = require('express');
const router = express.Router();
const emergencyController = require('./emergency.controller');
const { 
  validateCreateEmergency, 
  validateUpdateEmergency, 
  validateStatusUpdate 
} = require('./emergency.validation');
const { authenticate } = require('../../middlewares/auth.middleware');

// All emergency endpoints require valid authentication
router.use(authenticate);

// Emergency Collection Endpoints
router.post('/', validateCreateEmergency, emergencyController.create);
router.get('/', emergencyController.getAll);
router.get('/my', emergencyController.getMy);

// Individual Emergency Document Endpoints
router.get('/:id', emergencyController.getById);
router.put('/:id', validateUpdateEmergency, emergencyController.update);
router.patch('/:id/status', validateStatusUpdate, emergencyController.updateStatus);
router.delete('/:id', emergencyController.deleteRecord);

module.exports = router;
