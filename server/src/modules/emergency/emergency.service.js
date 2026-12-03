const Emergency = require('./emergency.model');
const { EMERGENCY_STATUS, ROLES, SOCKET_EVENTS } = require('../../constants');
const { getIO } = require('../../config/socket');
const logger = require('../../config/logger');
const realtimeService = require('../realtime/realtime.service');

/**
 * Safely emit Socket.IO events if engine is available
 */
const emitSocketEvent = (eventName, data) => {
  try {
    const io = getIO();
    if (io) {
      io.emit(eventName, data);
      logger.debug(`Socket event emitted: ${eventName}`);
    }
  } catch (err) {
    logger.debug(`Socket emit skipped: ${err.message}`);
  }

  // Coordinate real-time room broadcasts & notification persistence
  realtimeService.handleEmergencyEvent(eventName, data).catch((err) => {
    logger.debug(`Realtime emergency coordination error: ${err.message}`);
  });
};

/**
 * Create a new emergency report
 */
const createEmergency = async (user, data) => {
  const contactPhone = data.contactPhone ? data.contactPhone.trim() : (user.phone || '');

  const emergency = new Emergency({
    reportedBy: user._id,
    title: data.title.trim(),
    description: data.description.trim(),
    emergencyType: data.emergencyType,
    severity: data.severity || 'medium',
    status: EMERGENCY_STATUS.REPORTED,
    location: {
      type: 'Point',
      coordinates: data.location.coordinates
    },
    address: data.address ? data.address.trim() : '',
    contactPhone,
    peopleAffected: data.peopleAffected || 1,
    imageUrl: data.imageUrl ? data.imageUrl.trim() : '',
    statusHistory: [
      {
        status: EMERGENCY_STATUS.REPORTED,
        changedBy: user._id,
        notes: 'Initial emergency report submitted'
      }
    ]
  });

  await emergency.save();
  logger.info(`Emergency incident reported: "${emergency.title}" [${emergency.emergencyType}/${emergency.severity}] by user ${user._id}`);

  // Emit real-time event to connected responders & admin room
  emitSocketEvent(SOCKET_EVENTS.EMERGENCY_REPORTED, {
    emergencyId: emergency._id,
    title: emergency.title,
    emergencyType: emergency.emergencyType,
    severity: emergency.severity,
    location: emergency.location,
    address: emergency.address,
    reportedBy: emergency.reportedBy,
    createdAt: emergency.createdAt
  });

  return emergency;
};

/**
 * Query emergencies with filtering, geospatial search, and pagination
 */
const getEmergencies = async (filters, user) => {
  const query = { isDeleted: false };

  // Status filter
  if (filters.status) {
    query.status = filters.status;
  }

  // Severity filter
  if (filters.severity) {
    query.severity = filters.severity;
  }

  // Emergency Type filter
  if (filters.emergencyType) {
    query.emergencyType = filters.emergencyType;
  }

  // Text search
  if (filters.search) {
    const searchRegex = new RegExp(filters.search.trim(), 'i');
    query.$or = [{ title: searchRegex }, { description: searchRegex }, { address: searchRegex }];
  }

  // Geospatial radius filter: ?near=lng,lat&radiusKm=50
  if (filters.near) {
    const parts = filters.near.split(',').map(Number);
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      const [lng, lat] = parts;
      const radiusKm = Number(filters.radiusKm) || 50;
      const radiusRadians = radiusKm / 6378.1; // Earth radius in km

      query.location = {
        $geoWithin: {
          $centerSphere: [[lng, lat], radiusRadians]
        }
      };
    }
  }

  // Pagination
  const page = Math.max(1, parseInt(filters.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(filters.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [emergencies, total] = await Promise.all([
    Emergency.find(query)
      .populate('reportedBy', 'name email phone role')
      .populate('triageInfo.verifiedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Emergency.countDocuments(query)
  ]);

  return {
    emergencies,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
};

/**
 * Retrieve emergencies reported by the current user
 */
const getMyEmergencies = async (userId, filters = {}) => {
  const page = Math.max(1, parseInt(filters.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(filters.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const query = { reportedBy: userId, isDeleted: false };

  const [emergencies, total] = await Promise.all([
    Emergency.find(query)
      .populate('triageInfo.verifiedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Emergency.countDocuments(query)
  ]);

  return {
    emergencies,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
};

/**
 * Retrieve a single emergency by ID
 */
const getEmergencyById = async (id) => {
  const emergency = await Emergency.findOne({ _id: id, isDeleted: false })
    .populate('reportedBy', 'name email phone role organization')
    .populate('triageInfo.verifiedBy', 'name email role organization')
    .populate('statusHistory.changedBy', 'name role');

  if (!emergency) {
    const error = new Error('Emergency record not found');
    error.statusCode = 404;
    error.code = 'EMERGENCY_NOT_FOUND';
    throw error;
  }

  return emergency;
};

/**
 * Update an existing emergency (ownership & status enforcement)
 */
const updateEmergency = async (id, user, updateData) => {
  const emergency = await Emergency.findOne({ _id: id, isDeleted: false });
  if (!emergency) {
    const error = new Error('Emergency record not found');
    error.statusCode = 404;
    error.code = 'EMERGENCY_NOT_FOUND';
    throw error;
  }

  // Ownership & permission guard
  const isOwner = emergency.reportedBy.toString() === user._id.toString();
  const isAdmin = user.role === ROLES.ADMIN;

  if (!isOwner && !isAdmin) {
    const error = new Error('Unauthorized: You do not have permission to modify this emergency report');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_MODIFICATION';
    throw error;
  }

  // Victims can only modify if report is still in 'reported' or 'under_review' status
  if (!isAdmin && emergency.status !== EMERGENCY_STATUS.REPORTED && emergency.status !== EMERGENCY_STATUS.UNDER_REVIEW) {
    const error = new Error(`Cannot modify an emergency that is already '${emergency.status}'. Contact an administrator.`);
    error.statusCode = 400;
    error.code = 'EMERGENCY_LOCKED';
    throw error;
  }

  if (updateData.title !== undefined) emergency.title = updateData.title.trim();
  if (updateData.description !== undefined) emergency.description = updateData.description.trim();
  if (updateData.emergencyType !== undefined) emergency.emergencyType = updateData.emergencyType;
  if (updateData.severity !== undefined) emergency.severity = updateData.severity;
  if (updateData.address !== undefined) emergency.address = updateData.address.trim();
  if (updateData.contactPhone !== undefined) emergency.contactPhone = updateData.contactPhone.trim();
  if (updateData.peopleAffected !== undefined) emergency.peopleAffected = updateData.peopleAffected;
  if (updateData.imageUrl !== undefined) emergency.imageUrl = updateData.imageUrl.trim();
  if (updateData.location !== undefined && updateData.location.coordinates) {
    emergency.location = {
      type: 'Point',
      coordinates: updateData.location.coordinates
    };
  }

  await emergency.save();
  logger.info(`Emergency ${emergency._id} updated by user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.EMERGENCY_UPDATED, {
    emergencyId: emergency._id,
    status: emergency.status,
    updatedAt: emergency.updatedAt
  });

  return emergency;
};

/**
 * Update emergency status & append to audit timeline
 */
const updateEmergencyStatus = async (id, user, { status, notes, priority }) => {
  const emergency = await Emergency.findOne({ _id: id, isDeleted: false });
  if (!emergency) {
    const error = new Error('Emergency record not found');
    error.statusCode = 404;
    error.code = 'EMERGENCY_NOT_FOUND';
    throw error;
  }

  const isOwner = emergency.reportedBy.toString() === user._id.toString();
  const role = user.role;

  // Enforce role-based status lifecycle permissions:
  let allowed = false;

  if (role === ROLES.ADMIN) {
    allowed = true; // Admin can change to any valid status
  } else if (role === ROLES.NGO) {
    // NGO can review and verify
    allowed = [EMERGENCY_STATUS.UNDER_REVIEW, EMERGENCY_STATUS.VERIFIED].includes(status);
  } else if (role === ROLES.HOSPITAL) {
    // Hospital can review medical cases
    allowed = [EMERGENCY_STATUS.UNDER_REVIEW, EMERGENCY_STATUS.IN_PROGRESS].includes(status);
  } else if (role === ROLES.VOLUNTEER) {
    // Volunteers can mark in_progress or resolved
    allowed = [EMERGENCY_STATUS.IN_PROGRESS, EMERGENCY_STATUS.RESOLVED].includes(status);
  } else if (isOwner) {
    // Victims can only cancel their own reports if not already resolved/in_progress
    if (status === EMERGENCY_STATUS.CANCELLED &&
        (emergency.status === EMERGENCY_STATUS.REPORTED || emergency.status === EMERGENCY_STATUS.UNDER_REVIEW)) {
      allowed = true;
    }
  }

  if (!allowed) {
    const error = new Error(`Role '${role}' is not authorized to transition emergency to status '${status}'`);
    error.statusCode = 403;
    error.code = 'FORBIDDEN_STATUS_TRANSITION';
    throw error;
  }

  // If transitioning to verified, populate triage metadata
  if (status === EMERGENCY_STATUS.VERIFIED) {
    emergency.triageInfo.verifiedBy = user._id;
    emergency.triageInfo.verifiedAt = new Date();
    if (priority) emergency.triageInfo.priority = priority;
    if (notes) emergency.triageInfo.notes = notes.trim();
  }

  // Update status & append history entry
  emergency.status = status;
  emergency.statusHistory.push({
    status,
    changedBy: user._id,
    changedAt: new Date(),
    notes: notes ? notes.trim() : `Status transitioned to ${status}`
  });

  await emergency.save();
  logger.info(`Emergency ${emergency._id} status changed to '${status}' by user ${user._id} (${user.role})`);

  emitSocketEvent(SOCKET_EVENTS.EMERGENCY_STATUS_UPDATED, {
    emergencyId: emergency._id,
    title: emergency.title,
    status: emergency.status,
    reportedBy: emergency.reportedBy,
    changedBy: { id: user._id, name: user.name, role: user.role },
    updatedAt: emergency.updatedAt
  });

  return emergency;
};

/**
 * Delete / cancel an emergency (soft-delete)
 */
const deleteEmergency = async (id, user) => {
  const emergency = await Emergency.findOne({ _id: id, isDeleted: false });
  if (!emergency) {
    const error = new Error('Emergency record not found');
    error.statusCode = 404;
    error.code = 'EMERGENCY_NOT_FOUND';
    throw error;
  }

  const isOwner = emergency.reportedBy.toString() === user._id.toString();
  const isAdmin = user.role === ROLES.ADMIN;

  if (!isOwner && !isAdmin) {
    const error = new Error('Unauthorized: You cannot cancel or delete this emergency report');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_DELETION';
    throw error;
  }

  // Victims can only cancel if reported or under_review
  if (!isAdmin && emergency.status !== EMERGENCY_STATUS.REPORTED && emergency.status !== EMERGENCY_STATUS.UNDER_REVIEW) {
    const error = new Error(`Cannot cancel emergency in active '${emergency.status}' state`);
    error.statusCode = 400;
    error.code = 'EMERGENCY_LOCKED';
    throw error;
  }

  emergency.isDeleted = true;
  emergency.status = EMERGENCY_STATUS.CANCELLED;
  emergency.statusHistory.push({
    status: EMERGENCY_STATUS.CANCELLED,
    changedBy: user._id,
    changedAt: new Date(),
    notes: 'Emergency report cancelled/deleted'
  });

  await emergency.save();
  logger.info(`Emergency ${emergency._id} cancelled/deleted by user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.EMERGENCY_STATUS_UPDATED, {
    emergencyId: emergency._id,
    status: EMERGENCY_STATUS.CANCELLED,
    isDeleted: true
  });

  return { id: emergency._id, cancelled: true };
};

module.exports = {
  createEmergency,
  getEmergencies,
  getMyEmergencies,
  getEmergencyById,
  updateEmergency,
  updateEmergencyStatus,
  deleteEmergency
};
