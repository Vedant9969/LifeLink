const express = require('express');
const router = express.Router();
const notificationController = require('./notification.controller');
const { validateIdParam, validateNotificationQuery } = require('./notification.validation');
const { authenticate } = require('../../middlewares/auth.middleware');

// All notification routes require authentication
router.use(authenticate);

// Specific paths before :id
router.get('/unread-count', notificationController.getUnreadCount);
router.patch('/read-all', notificationController.markAllAsRead);
router.post('/read-all', notificationController.markAllAsRead);

// List notifications
router.get('/', validateNotificationQuery, notificationController.getUserNotifications);

// Specific notification actions
router.patch('/:id/read', validateIdParam, notificationController.markAsRead);
router.delete('/:id', validateIdParam, notificationController.deleteNotification);

module.exports = router;
