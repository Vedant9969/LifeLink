const ReliefRequest = require('./reliefRequest.model');
const Emergency = require('../emergency/emergency.model');
const { 
  ROLES, 
  RELIEF_PRIORITY, 
  RELIEF_REQUEST_STATUS, 
  EMERGENCY_STATUS, 
  SOCKET_EVENTS,
  VOLUNTEER_AVAILABILITY_STATUS
} = require('../../constants');
const { getIO } = require('../../config/socket');
const logger = require('../../config/logger');
const realtimeService = require('../realtime/realtime.service');

/**
 * Helper to emit Socket.IO events safely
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
  realtimeService.handleReliefRequestEvent(eventName, data).catch((err) => {
    logger.debug(`Realtime relief request coordination error: ${err.message}`);
  });
};

/**
 * Create a Relief Request from a verified Emergency
 */
const createReliefRequest = async (user, data) => {
  // Role authorization: Only Admin, NGO, and Hospital can create formal relief requests
  if (![ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL].includes(user.role)) {
    const error = new Error(`Role '${user.role}' is not authorized to create formal relief requests`);
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  // 1. Verify Emergency exists and is active
  const emergency = await Emergency.findOne({ _id: data.emergencyId, isDeleted: false });
  if (!emergency) {
    const error = new Error('Associated emergency incident not found');
    error.statusCode = 404;
    error.code = 'EMERGENCY_NOT_FOUND';
    throw error;
  }

  // 2. Check Emergency status: Must be verified (or under_review for Admin override)
  if (emergency.status !== EMERGENCY_STATUS.VERIFIED && user.role !== ROLES.ADMIN) {
    const error = new Error(`Cannot create relief request: Emergency report must be 'verified' before requesting relief resources (current status: '${emergency.status}')`);
    error.statusCode = 400;
    error.code = 'EMERGENCY_NOT_VERIFIED';
    throw error;
  }

  // 3. Inherit location & priority from Emergency
  const inheritedLocation = {
    type: 'Point',
    coordinates: emergency.location.coordinates,
    address: emergency.address || ''
  };

  const priority = data.priority || emergency.triageInfo?.priority || RELIEF_PRIORITY.P2_HIGH;

  // 4. Create ReliefRequest record
  const reliefRequest = new ReliefRequest({
    emergencyId: emergency._id,
    requestedBy: user._id,
    title: data.title.trim(),
    description: data.description.trim(),
    assistanceType: data.assistanceType,
    priority,
    status: RELIEF_REQUEST_STATUS.PENDING,
    location: inheritedLocation,
    requestedItems: data.requestedItems || [],
    notes: data.notes ? data.notes.trim() : '',
    statusHistory: [
      {
        status: RELIEF_REQUEST_STATUS.PENDING,
        changedBy: user._id,
        notes: 'Initial relief request created from verified emergency'
      }
    ]
  });

  await reliefRequest.save();
  logger.info(`Relief request created: "${reliefRequest.title}" [${reliefRequest.assistanceType}/${reliefRequest.priority}] by user ${user._id}`);

  // 5. Synchronize Emergency status: transition emergency to 'assigned'
  if (emergency.status === EMERGENCY_STATUS.VERIFIED) {
    emergency.status = EMERGENCY_STATUS.ASSIGNED;
    emergency.statusHistory.push({
      status: EMERGENCY_STATUS.ASSIGNED,
      changedBy: user._id,
      notes: `Relief request '${reliefRequest.title}' created and dispatch initiated`
    });
    await emergency.save();
    logger.info(`Emergency ${emergency._id} transitioned to 'assigned' via relief request creation`);
  }

  // 6. Emit real-time Socket.IO event
  emitSocketEvent(SOCKET_EVENTS.RELIEF_REQUEST_CREATED, {
    reliefRequestId: reliefRequest._id,
    emergencyId: emergency._id,
    title: reliefRequest.title,
    assistanceType: reliefRequest.assistanceType,
    priority: reliefRequest.priority,
    status: reliefRequest.status,
    createdAt: reliefRequest.createdAt
  });

  return reliefRequest;
};

/**
 * Query relief requests with filtering and pagination
 */
const getReliefRequests = async (filters, user) => {
  const query = { isDeleted: false };

  // Status filter
  if (filters.status) query.status = filters.status;

  // Priority filter
  if (filters.priority) query.priority = filters.priority;

  // Assistance Type filter
  if (filters.assistanceType) query.assistanceType = filters.assistanceType;

  // Emergency reference filter
  if (filters.emergencyId) query.emergencyId = filters.emergencyId;

  // Assigned To filter
  if (filters.assignedTo) query.assignedTo = filters.assignedTo;

  // Search keyword in title or description
  if (filters.search) {
    const searchRegex = new RegExp(filters.search.trim(), 'i');
    query.$or = [{ title: searchRegex }, { description: searchRegex }];
  }

  // Victim Privacy: If user is a Victim, they may only access relief requests linked to their own emergencies
  if (user.role === ROLES.VICTIM) {
    const userEmergencies = await Emergency.find({ reportedBy: user._id, isDeleted: false }).select('_id');
    const emergencyIds = userEmergencies.map((e) => e._id);
    query.emergencyId = { $in: emergencyIds };
  }

  // Pagination
  const page = Math.max(1, parseInt(filters.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(filters.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [reliefRequests, total] = await Promise.all([
    ReliefRequest.find(query)
      .populate('emergencyId', 'title emergencyType severity status location address reportedBy')
      .populate('requestedBy', 'name email phone role organization')
      .populate('assignedTo', 'name email phone role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ReliefRequest.countDocuments(query)
  ]);

  return {
    reliefRequests,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
};

/**
 * Retrieve current user's relevant relief requests
 */
const getMyReliefRequests = async (user, filters = {}) => {
  const page = Math.max(1, parseInt(filters.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(filters.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const query = { isDeleted: false };

  if (user.role === ROLES.VICTIM) {
    // Find requests for emergencies reported by this victim
    const userEmergencies = await Emergency.find({ reportedBy: user._id, isDeleted: false }).select('_id');
    query.emergencyId = { $in: userEmergencies.map((e) => e._id) };
  } else if (user.role === ROLES.VOLUNTEER) {
    // Requests assigned to this volunteer
    query.assignedTo = user._id;
  } else {
    // Requests created by this NGO / Hospital / Admin
    query.requestedBy = user._id;
  }

  const [reliefRequests, total] = await Promise.all([
    ReliefRequest.find(query)
      .populate('emergencyId', 'title emergencyType severity status location address')
      .populate('assignedTo', 'name email phone role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ReliefRequest.countDocuments(query)
  ]);

  return {
    reliefRequests,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
};

/**
 * Retrieve a single relief request by ID with privacy guard
 */
const getReliefRequestById = async (id, user) => {
  const reliefRequest = await ReliefRequest.findOne({ _id: id, isDeleted: false })
    .populate({
      path: 'emergencyId',
      select: 'title description emergencyType severity status location address reportedBy contactPhone',
      populate: { path: 'reportedBy', select: 'name email phone role' }
    })
    .populate('requestedBy', 'name email phone role organization')
    .populate('assignedTo', 'name email phone role')
    .populate('statusHistory.changedBy', 'name role');

  if (!reliefRequest) {
    const error = new Error('Relief request record not found');
    error.statusCode = 404;
    error.code = 'RELIEF_REQUEST_NOT_FOUND';
    throw error;
  }

  // Victim privacy check: Victim cannot access requests unrelated to their emergencies
  if (user.role === ROLES.VICTIM) {
    const emergencyReporterId = reliefRequest.emergencyId?.reportedBy?._id || reliefRequest.emergencyId?.reportedBy;
    if (!emergencyReporterId || emergencyReporterId.toString() !== user._id.toString()) {
      const error = new Error('Access denied: You are not authorized to view this private relief request');
      error.statusCode = 403;
      error.code = 'FORBIDDEN_ACCESS';
      throw error;
    }
  }

  return reliefRequest;
};

/**
 * Update relief request details (restricted to creator or Admin)
 */
const updateReliefRequest = async (id, user, updateData) => {
  const reliefRequest = await ReliefRequest.findOne({ _id: id, isDeleted: false });
  if (!reliefRequest) {
    const error = new Error('Relief request record not found');
    error.statusCode = 404;
    error.code = 'RELIEF_REQUEST_NOT_FOUND';
    throw error;
  }

  const isCreator = reliefRequest.requestedBy.toString() === user._id.toString();
  const isAdmin = user.role === ROLES.ADMIN;

  if (!isCreator && !isAdmin) {
    const error = new Error('Unauthorized: Only the requesting organization or an administrator can modify this relief request');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_MODIFICATION';
    throw error;
  }

  // Cannot modify if already in active operation, fulfilled, or closed
  if (!isAdmin && ![RELIEF_REQUEST_STATUS.PENDING, RELIEF_REQUEST_STATUS.APPROVED].includes(reliefRequest.status)) {
    const error = new Error(`Cannot modify relief request in '${reliefRequest.status}' state`);
    error.statusCode = 400;
    error.code = 'REQUEST_LOCKED';
    throw error;
  }

  if (updateData.title !== undefined) reliefRequest.title = updateData.title.trim();
  if (updateData.description !== undefined) reliefRequest.description = updateData.description.trim();
  if (updateData.assistanceType !== undefined) reliefRequest.assistanceType = updateData.assistanceType;
  if (updateData.priority !== undefined) reliefRequest.priority = updateData.priority;
  if (updateData.requestedItems !== undefined) reliefRequest.requestedItems = updateData.requestedItems;
  if (updateData.notes !== undefined) reliefRequest.notes = updateData.notes.trim();

  await reliefRequest.save();
  logger.info(`Relief request ${reliefRequest._id} updated by user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.RELIEF_REQUEST_UPDATED, {
    reliefRequestId: reliefRequest._id,
    status: reliefRequest.status,
    updatedAt: reliefRequest.updatedAt
  });

  return reliefRequest;
};

/**
 * Transition relief request status with RBAC enforcement and Emergency sync
 */
const updateReliefRequestStatus = async (id, user, { status, assignedTo, notes }) => {
  const reliefRequest = await ReliefRequest.findOne({ _id: id, isDeleted: false });
  if (!reliefRequest) {
    const error = new Error('Relief request record not found');
    error.statusCode = 404;
    error.code = 'RELIEF_REQUEST_NOT_FOUND';
    throw error;
  }

  const role = user.role;
  const isCreator = reliefRequest.requestedBy.toString() === user._id.toString();
  const isAssigned = reliefRequest.assignedTo && reliefRequest.assignedTo.toString() === user._id.toString();

  // Validate allowed status transitions per role:
  let allowed = false;

  if (role === ROLES.ADMIN) {
    allowed = true; // Admin has full lifecycle transition authority
  } else if (role === ROLES.NGO) {
    // NGO can approve, assign, start, fulfill, or cancel their own
    if ([RELIEF_REQUEST_STATUS.APPROVED, RELIEF_REQUEST_STATUS.ASSIGNED, RELIEF_REQUEST_STATUS.IN_PROGRESS, RELIEF_REQUEST_STATUS.FULFILLED].includes(status)) {
      allowed = true;
    } else if (status === RELIEF_REQUEST_STATUS.CANCELLED && isCreator) {
      allowed = true;
    }
  } else if (role === ROLES.HOSPITAL) {
    // Hospital can manage medical relief lifecycle
    if ([RELIEF_REQUEST_STATUS.APPROVED, RELIEF_REQUEST_STATUS.IN_PROGRESS, RELIEF_REQUEST_STATUS.FULFILLED].includes(status)) {
      allowed = true;
    }
  } else if (role === ROLES.VOLUNTEER && isAssigned) {
    // Assigned volunteer can advance to in_progress or fulfilled
    if ([RELIEF_REQUEST_STATUS.IN_PROGRESS, RELIEF_REQUEST_STATUS.FULFILLED].includes(status)) {
      allowed = true;
    }
  }

  if (!allowed) {
    const error = new Error(`Role '${role}' is not authorized to transition relief request to status '${status}'`);
    error.statusCode = 403;
    error.code = 'FORBIDDEN_STATUS_TRANSITION';
    throw error;
  }

  // Lifecycle updates
  if (status === RELIEF_REQUEST_STATUS.ASSIGNED && assignedTo) {
    reliefRequest.assignedTo = assignedTo;
  }

  if (status === RELIEF_REQUEST_STATUS.FULFILLED) {
    reliefRequest.fulfilledAt = new Date();

    // If a volunteer was assigned, update their completed assignments and restore availability
    if (reliefRequest.assignedTo) {
      try {
        const VolunteerProfile = require('../volunteer/volunteer.model');
        const vProfile = await VolunteerProfile.findOne({ userId: reliefRequest.assignedTo });
        if (vProfile) {
          vProfile.completedAssignments = (vProfile.completedAssignments || 0) + 1;
          if (vProfile.availabilityStatus === VOLUNTEER_AVAILABILITY_STATUS.BUSY) {
            vProfile.availabilityStatus = VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE;
          }
          await vProfile.save();
        }
      } catch (err) {
        logger.warn(`Could not update volunteer profile on fulfillment: ${err.message}`);
      }
    }
  }

  if (status === RELIEF_REQUEST_STATUS.CLOSED) {
    reliefRequest.closedAt = new Date();
  }

  reliefRequest.status = status;
  reliefRequest.statusHistory.push({
    status,
    changedBy: user._id,
    changedAt: new Date(),
    notes: notes ? notes.trim() : `Status updated to ${status}`
  });

  await reliefRequest.save();
  logger.info(`Relief request ${reliefRequest._id} status changed to '${status}' by user ${user._id}`);

  // Synchronize Emergency status: When fulfilled or closed, update the associated emergency if appropriate
  if ([RELIEF_REQUEST_STATUS.FULFILLED, RELIEF_REQUEST_STATUS.CLOSED].includes(status)) {
    const emergency = await Emergency.findById(reliefRequest.emergencyId);
    if (emergency && emergency.status !== EMERGENCY_STATUS.RESOLVED) {
      emergency.status = EMERGENCY_STATUS.RESOLVED;
      emergency.statusHistory.push({
        status: EMERGENCY_STATUS.RESOLVED,
        changedBy: user._id,
        notes: `Emergency resolved: Associated relief request '${reliefRequest.title}' fulfilled`
      });
      await emergency.save();
      logger.info(`Associated Emergency ${emergency._id} marked 'resolved' following relief fulfillment`);
    }
  }

  emitSocketEvent(SOCKET_EVENTS.RELIEF_REQUEST_STATUS_UPDATED, {
    reliefRequestId: reliefRequest._id,
    status: reliefRequest.status,
    changedBy: { id: user._id, name: user.name, role: user.role },
    updatedAt: reliefRequest.updatedAt
  });

  return reliefRequest;
};

/**
 * Soft-delete / cancel a relief request
 */
const deleteReliefRequest = async (id, user) => {
  const reliefRequest = await ReliefRequest.findOne({ _id: id, isDeleted: false });
  if (!reliefRequest) {
    const error = new Error('Relief request record not found');
    error.statusCode = 404;
    error.code = 'RELIEF_REQUEST_NOT_FOUND';
    throw error;
  }

  const isCreator = reliefRequest.requestedBy.toString() === user._id.toString();
  const isAdmin = user.role === ROLES.ADMIN;

  if (!isCreator && !isAdmin) {
    const error = new Error('Unauthorized: You cannot cancel or delete this relief request');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_DELETION';
    throw error;
  }

  if (!isAdmin && [RELIEF_REQUEST_STATUS.IN_PROGRESS, RELIEF_REQUEST_STATUS.FULFILLED, RELIEF_REQUEST_STATUS.CLOSED].includes(reliefRequest.status)) {
    const error = new Error(`Cannot cancel relief request in active '${reliefRequest.status}' state`);
    error.statusCode = 400;
    error.code = 'REQUEST_LOCKED';
    throw error;
  }

  reliefRequest.isDeleted = true;
  reliefRequest.status = RELIEF_REQUEST_STATUS.CANCELLED;
  reliefRequest.statusHistory.push({
    status: RELIEF_REQUEST_STATUS.CANCELLED,
    changedBy: user._id,
    changedAt: new Date(),
    notes: 'Relief request cancelled/withdrawn'
  });

  await reliefRequest.save();
  logger.info(`Relief request ${reliefRequest._id} cancelled by user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.RELIEF_REQUEST_STATUS_UPDATED, {
    reliefRequestId: reliefRequest._id,
    status: RELIEF_REQUEST_STATUS.CANCELLED,
    isDeleted: true
  });

  return { id: reliefRequest._id, cancelled: true };
};

/**
 * Assign a volunteer to a Relief Request
 */
const assignVolunteer = async (reliefRequestId, volunteerUserId, user, notes = '') => {
  // 1. Authorization: Only Admin, NGO, Hospital can assign volunteers
  if (![ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL].includes(user.role)) {
    const error = new Error(`Role '${user.role}' is not authorized to assign volunteers to relief requests`);
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  // 2. Find Relief Request
  const reliefRequest = await ReliefRequest.findOne({ _id: reliefRequestId, isDeleted: false });
  if (!reliefRequest) {
    const error = new Error('Relief request not found');
    error.statusCode = 404;
    error.code = 'RELIEF_REQUEST_NOT_FOUND';
    throw error;
  }

  // 3. Verify Relief Request is in assignable state (pending, approved, or assigned)
  if ([RELIEF_REQUEST_STATUS.FULFILLED, RELIEF_REQUEST_STATUS.CLOSED, RELIEF_REQUEST_STATUS.CANCELLED].includes(reliefRequest.status)) {
    const error = new Error(`Cannot assign volunteer to relief request in '${reliefRequest.status}' state`);
    error.statusCode = 400;
    error.code = 'INVALID_REQUEST_STATE';
    throw error;
  }

  // 4. Verify selected user exists and is a volunteer
  const User = require('../auth/user.model');
  const volunteerUser = await User.findById(volunteerUserId);
  if (!volunteerUser || volunteerUser.role !== ROLES.VOLUNTEER) {
    const error = new Error('Assigned user must be a registered volunteer');
    error.statusCode = 400;
    error.code = 'INVALID_VOLUNTEER_USER';
    throw error;
  }

  // 5. Verify volunteer has active VolunteerProfile and is available
  const VolunteerProfile = require('../volunteer/volunteer.model');
  const volunteerProfile = await VolunteerProfile.findOne({ userId: volunteerUserId });
  if (!volunteerProfile) {
    const error = new Error('Volunteer profile not found or uninitialized');
    error.statusCode = 400;
    error.code = 'VOLUNTEER_PROFILE_NOT_FOUND';
    throw error;
  }

  if (!volunteerProfile.isAvailable || volunteerProfile.availabilityStatus !== VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE) {
    const error = new Error(`Volunteer is currently not available for new assignments (status: '${volunteerProfile.availabilityStatus}')`);
    error.statusCode = 400;
    error.code = 'VOLUNTEER_UNAVAILABLE';
    throw error;
  }

  // 6. Update ReliefRequest
  reliefRequest.assignedTo = volunteerUserId;
  reliefRequest.status = RELIEF_REQUEST_STATUS.ASSIGNED;
  reliefRequest.statusHistory.push({
    status: RELIEF_REQUEST_STATUS.ASSIGNED,
    changedBy: user._id,
    changedAt: new Date(),
    notes: notes ? notes.trim() : `Assigned to volunteer ${volunteerUser.name}`
  });
  await reliefRequest.save();

  // 7. Update VolunteerProfile workload & availability
  volunteerProfile.totalAssignments = (volunteerProfile.totalAssignments || 0) + 1;
  volunteerProfile.availabilityStatus = VOLUNTEER_AVAILABILITY_STATUS.BUSY;
  await volunteerProfile.save();

  logger.info(`Volunteer ${volunteerUserId} assigned to relief request ${reliefRequestId} by user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.VOLUNTEER_ASSIGNED, {
    reliefRequestId: reliefRequest._id,
    title: reliefRequest.title,
    volunteerId: volunteerProfile._id,
    volunteerUserId: volunteerUser._id,
    volunteerName: volunteerUser.name,
    assignedBy: { id: user._id, name: user.name, role: user.role }
  });

  emitSocketEvent(SOCKET_EVENTS.RELIEF_REQUEST_STATUS_UPDATED, {
    reliefRequestId: reliefRequest._id,
    status: RELIEF_REQUEST_STATUS.ASSIGNED,
    assignedTo: volunteerUserId,
    changedBy: { id: user._id, name: user.name, role: user.role },
    updatedAt: reliefRequest.updatedAt
  });

  return ReliefRequest.findById(reliefRequest._id)
    .populate('requestedBy', 'name email phone organization role')
    .populate('assignedTo', 'name email phone organization role')
    .populate('emergencyId', 'title description location emergencyType severity status');
};

/**
 * Unassign or release a volunteer from a Relief Request
 */
const unassignVolunteer = async (reliefRequestId, user, reason = '') => {
  const reliefRequest = await ReliefRequest.findOne({ _id: reliefRequestId, isDeleted: false });
  if (!reliefRequest) {
    const error = new Error('Relief request not found');
    error.statusCode = 404;
    error.code = 'RELIEF_REQUEST_NOT_FOUND';
    throw error;
  }

  if (!reliefRequest.assignedTo) {
    const error = new Error('Relief request has no assigned volunteer to release');
    error.statusCode = 400;
    error.code = 'NO_ASSIGNMENT';
    throw error;
  }

  const assignedVolunteerId = reliefRequest.assignedTo;
  const isAssignedVolunteer = assignedVolunteerId.toString() === user._id.toString();
  const isAuthorizedManager = [ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL].includes(user.role);

  if (!isAssignedVolunteer && !isAuthorizedManager) {
    const error = new Error('Unauthorized to release this assignment');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  reliefRequest.assignedTo = null;
  reliefRequest.status = RELIEF_REQUEST_STATUS.APPROVED;
  reliefRequest.statusHistory.push({
    status: RELIEF_REQUEST_STATUS.APPROVED,
    changedBy: user._id,
    changedAt: new Date(),
    notes: reason ? reason.trim() : `Volunteer assignment released by ${user.name}`
  });
  await reliefRequest.save();

  // Reset volunteer availability
  const VolunteerProfile = require('../volunteer/volunteer.model');
  const volunteerProfile = await VolunteerProfile.findOne({ userId: assignedVolunteerId });
  if (volunteerProfile && volunteerProfile.availabilityStatus === VOLUNTEER_AVAILABILITY_STATUS.BUSY) {
    volunteerProfile.availabilityStatus = VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE;
    await volunteerProfile.save();
  }

  emitSocketEvent(SOCKET_EVENTS.VOLUNTEER_ASSIGNMENT_UPDATED, {
    reliefRequestId: reliefRequest._id,
    volunteerUserId: assignedVolunteerId,
    status: 'unassigned',
    releasedBy: { id: user._id, name: user.name, role: user.role }
  });

  return ReliefRequest.findById(reliefRequest._id)
    .populate('requestedBy', 'name email phone organization role')
    .populate('emergencyId', 'title description location emergencyType severity status');
};

module.exports = {
  createReliefRequest,
  getReliefRequests,
  getMyReliefRequests,
  getReliefRequestById,
  updateReliefRequest,
  updateReliefRequestStatus,
  deleteReliefRequest,
  assignVolunteer,
  unassignVolunteer
};
