const { getIO, emitToRoom, emitToUser } = require('../../config/socket');
const { 
  SOCKET_EVENTS, 
  ROLES, 
  NOTIFICATION_TYPE, 
  NOTIFICATION_SEVERITY 
} = require('../../constants');
const notificationService = require('../notification/notification.service');
const User = require('../auth/user.model');
const logger = require('../../config/logger');

/**
 * Fetch coordinator recipient IDs (Admins, NGOs, Hospitals)
 */
const getCoordinatorIds = async () => {
  try {
    const coordinators = await User.find({
      role: { $in: [ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL] },
      isActive: true
    }).select('_id');
    return coordinators.map((c) => c._id);
  } catch (err) {
    logger.warn(`Failed to query coordinator IDs: ${err.message}`);
    return [];
  }
};

/**
 * Fetch admin recipient IDs
 */
const getAdminIds = async () => {
  try {
    const admins = await User.find({
      role: ROLES.ADMIN,
      isActive: true
    }).select('_id');
    return admins.map((a) => a._id);
  } catch (err) {
    logger.warn(`Failed to query admin IDs: ${err.message}`);
    return [];
  }
};

/**
 * Coordinate Emergency Domain Events
 */
const handleEmergencyEvent = async (eventName, data) => {
  try {
    // 1. Always emit raw domain event to rooms
    emitToRoom('admin_room', eventName, data);
    emitToRoom('coordinator_room', eventName, data);
    emitToRoom('public_room', eventName, data);

    if (eventName === SOCKET_EVENTS.EMERGENCY_REPORTED) {
      // If critical or high severity, generate in-app notification for coordinators
      if (data.severity === 'critical' || data.severity === 'high') {
        const coordinatorIds = await getCoordinatorIds();
        const typeLabel = (data.category || data.emergencyType || 'Emergency').toUpperCase();
        await notificationService.notifyUsers(coordinatorIds, {
          type: NOTIFICATION_TYPE.EMERGENCY_CREATED,
          title: `🚨 Critical ${typeLabel} Reported`,
          message: `Emergency "${data.title}" reported at ${data.address || 'Field Location'}. Urgent response required.`,
          severity: NOTIFICATION_SEVERITY.CRITICAL,
          entityType: 'emergency',
          entityId: data.emergencyId || data._id,
          metadata: {
            severity: data.severity,
            category: data.category || data.emergencyType,
            location: data.location
          }
        });
      }
    }

    if (eventName === SOCKET_EVENTS.EMERGENCY_STATUS_UPDATED) {
      // Notify the reporting victim if known
      if (data.reportedBy) {
        emitToUser(data.reportedBy, eventName, data);
        await notificationService.createNotification({
          recipient: data.reportedBy,
          type: NOTIFICATION_TYPE.EMERGENCY_STATUS_CHANGED,
          title: 'Emergency Report Status Updated',
          message: `Your emergency incident "${data.title || 'Report'}" status was updated to: ${data.status.toUpperCase()}.`,
          severity: data.status === 'resolved' ? NOTIFICATION_SEVERITY.SUCCESS : NOTIFICATION_SEVERITY.INFO,
          entityType: 'emergency',
          entityId: data.emergencyId || data._id,
          metadata: { status: data.status }
        }).catch((err) => logger.debug(`Victim notification skipped: ${err.message}`));
      }
    }
  } catch (err) {
    logger.error(`Error in handleEmergencyEvent: ${err.message}`);
  }
};

/**
 * Coordinate Relief Request Domain Events
 */
const handleReliefRequestEvent = async (eventName, data) => {
  try {
    emitToRoom('admin_room', eventName, data);
    emitToRoom('coordinator_room', eventName, data);

    if (eventName === SOCKET_EVENTS.RELIEF_REQUEST_CREATED) {
      if (data.priority === 'P1_URGENT' || data.priority === 'critical') {
        const coordinatorIds = await getCoordinatorIds();
        await notificationService.notifyUsers(coordinatorIds, {
          type: NOTIFICATION_TYPE.RELIEF_REQUEST_CREATED,
          title: '🚨 High-Priority Relief Request Created',
          message: `Relief request "${data.title}" (${data.priority}) requires supply allocation and dispatch.`,
          severity: NOTIFICATION_SEVERITY.CRITICAL,
          entityType: 'relief_request',
          entityId: data.reliefRequestId || data._id,
          metadata: { priority: data.priority, assistanceType: data.assistanceType }
        });
      }
    }

    if (eventName === SOCKET_EVENTS.VOLUNTEER_ASSIGNED) {
      const volunteerId = data.volunteerUserId || data.assignedTo;
      if (volunteerId) {
        emitToUser(volunteerId, eventName, data);
        await notificationService.createNotification({
          recipient: volunteerId,
          type: NOTIFICATION_TYPE.VOLUNTEER_ASSIGNED,
          title: 'New Relief Mission Assigned',
          message: `You have been assigned to Relief Mission "${data.title || 'Disaster Relief'}". Check your mission briefing.`,
          severity: NOTIFICATION_SEVERITY.INFO,
          entityType: 'relief_request',
          entityId: data.reliefRequestId,
          metadata: { reliefRequestId: data.reliefRequestId }
        }).catch((err) => logger.debug(`Volunteer assignment notification skipped: ${err.message}`));
      }
    }
  } catch (err) {
    logger.error(`Error in handleReliefRequestEvent: ${err.message}`);
  }
};

/**
 * Coordinate Volunteer Domain Events
 */
const handleVolunteerEvent = async (eventName, data) => {
  try {
    emitToRoom('coordinator_room', eventName, data);
    emitToRoom('admin_room', eventName, data);

    if (data.userId) {
      emitToUser(data.userId, eventName, data);
    }
  } catch (err) {
    logger.error(`Error in handleVolunteerEvent: ${err.message}`);
  }
};

/**
 * Coordinate Resource Domain Events
 */
const handleResourceEvent = async (eventName, data) => {
  try {
    emitToRoom('admin_room', eventName, data);
    emitToRoom('coordinator_room', eventName, data);

    if (eventName === SOCKET_EVENTS.RESOURCE_STOCK_UPDATED) {
      // Check low stock condition
      if (data.availableQuantity !== undefined && data.minimumStockLevel !== undefined) {
        if (data.availableQuantity <= data.minimumStockLevel) {
          const coordinatorIds = await getCoordinatorIds();
          await notificationService.notifyUsers(coordinatorIds, {
            type: NOTIFICATION_TYPE.RESOURCE_STOCK_WARNING,
            title: '⚠️ Resource Stock Depletion Warning',
            message: `Resource stock has fallen to ${data.availableQuantity} units (minimum threshold: ${data.minimumStockLevel}). Intake replenishment required.`,
            severity: NOTIFICATION_SEVERITY.WARNING,
            entityType: 'resource',
            entityId: data.resourceId,
            metadata: {
              availableQuantity: data.availableQuantity,
              minimumStockLevel: data.minimumStockLevel
            }
          });
        }
      }
    }

    if (eventName === SOCKET_EVENTS.RESOURCE_DISTRIBUTED) {
      const coordinatorIds = await getCoordinatorIds();
      await notificationService.notifyUsers(coordinatorIds, {
        type: NOTIFICATION_TYPE.RESOURCE_DISTRIBUTED,
        title: '✅ Supplies Successfully Delivered',
        message: `${data.quantity} units of supplies have been verified and delivered to the field.`,
        severity: NOTIFICATION_SEVERITY.SUCCESS,
        entityType: 'resource',
        entityId: data.resourceId,
        metadata: { quantity: data.quantity }
      });
    }
  } catch (err) {
    logger.error(`Error in handleResourceEvent: ${err.message}`);
  }
};

/**
 * Coordinate Relief Center Domain Events
 */
const handleReliefCenterEvent = async (eventName, data) => {
  try {
    emitToRoom('admin_room', eventName, data);
    emitToRoom('coordinator_room', eventName, data);
    emitToRoom('public_room', eventName, data);

    if (eventName === SOCKET_EVENTS.RELIEF_CENTER_CAPACITY_UPDATED) {
      if (data.status === 'full' || (data.availableCapacity !== undefined && data.availableCapacity <= 0)) {
        const coordinatorIds = await getCoordinatorIds();
        await notificationService.notifyUsers(coordinatorIds, {
          type: NOTIFICATION_TYPE.RELIEF_CENTER_CAPACITY_WARNING,
          title: '⚠️ Relief Center Full Capacity Alert',
          message: `Relief facility has reached 100% capacity (${data.currentOccupancy}/${data.capacity}). Reroute incoming evacuees.`,
          severity: NOTIFICATION_SEVERITY.WARNING,
          entityType: 'relief_center',
          entityId: data.centerId,
          metadata: {
            capacity: data.capacity,
            currentOccupancy: data.currentOccupancy
          }
        });
      }
    }
  } catch (err) {
    logger.error(`Error in handleReliefCenterEvent: ${err.message}`);
  }
};

module.exports = {
  handleEmergencyEvent,
  handleReliefRequestEvent,
  handleVolunteerEvent,
  handleResourceEvent,
  handleReliefCenterEvent,
  getCoordinatorIds,
  getAdminIds
};
