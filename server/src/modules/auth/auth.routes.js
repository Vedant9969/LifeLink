const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const { validateRegistration, validateLogin, validateProfileUpdate } = require('./auth.validation');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/rbac.middleware');
const { ROLES } = require('../../constants');

// Public routes
router.post('/register', validateRegistration, authController.register);
router.post('/login', validateLogin, authController.login);

// Authenticated private routes
router.get('/me', authenticate, authController.getMe);
router.put('/profile', authenticate, validateProfileUpdate, authController.updateProfile);

// RBAC demonstration route (Admin only)
router.get('/admin-check', authenticate, authorizeRoles(ROLES.ADMIN), authController.adminCheck);

module.exports = router;
