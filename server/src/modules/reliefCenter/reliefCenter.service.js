const ReliefCenter = require('./reliefCenter.model');
const Resource = require('../resource/resource.model');
const { ROLES, RELIEF_CENTER_STATUS, SOCKET_EVENTS } = require('../../constants');
const { getIO } = require('../../config/socket');
const logger = require('../../config/logger');
const realtimeService = require('../realtime/realtime.service');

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
  realtimeService.handleReliefCenterEvent(eventName, data).catch((err) => {
    logger.debug(`Realtime relief center coordination error: ${err.message}`);
  });
};

const calculateDistanceKm = (coords1, coords2) => {
  if (!coords1 || !coords2 || coords1.length < 2 || coords2.length < 2) return null;
  const [lon1, lat1] = coords1;
  const [lon2, lat2] = coords2;

  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
};

const createReliefCenter = async (user, data) => {
  if (![ROLES.ADMIN, ROLES.NGO].includes(user.role)) {
    const error = new Error(`Role '${user.role}' is not authorized to register relief centers`);
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  const centerData = {
    name: data.name.trim(),
    description: data.description ? data.description.trim() : '',
    centerType: data.centerType,
    address: data.address.trim(),
    location: {
      type: 'Point',
      coordinates: data.location.coordinates
    },
    contactPhone: data.contactPhone ? data.contactPhone.trim() : user.phone || '',
    contactEmail: data.contactEmail ? data.contactEmail.trim() : user.email || '',
    capacity: data.capacity,
    currentOccupancy: data.currentOccupancy || 0,
    availableCapacity: Math.max(0, data.capacity - (data.currentOccupancy || 0)),
    status: data.status || RELIEF_CENTER_STATUS.ACTIVE,
    operatingHours: data.operatingHours ? data.operatingHours.trim() : '24/7',
    facilities: data.facilities || [],
    managedBy: user._id
  };

  const center = new ReliefCenter(centerData);
  await center.save();

  logger.info(`Relief center created: "${center.name}" (${center.centerType}, capacity: ${center.capacity}) by user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.RELIEF_CENTER_UPDATED, {
    centerId: center._id,
    name: center.name,
    centerType: center.centerType,
    capacity: center.capacity,
    status: center.status
  });

  return center;
};

const getReliefCenters = async (query = {}, user) => {
  const { centerType, status, availableOnly, search, page = 1, limit = 20 } = query;
  const filter = { isActive: true };

  if (centerType) filter.centerType = centerType;
  if (status) filter.status = status;

  if (availableOnly === 'true' || availableOnly === true) {
    filter.status = { $ne: RELIEF_CENTER_STATUS.FULL };
    filter.availableCapacity = { $gt: 0 };
  }

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { address: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.max(1, parseInt(limit, 10));
  const take = Math.min(100, Math.max(1, parseInt(limit, 10)));

  const centers = await ReliefCenter.find(filter)
    .populate('managedBy', 'name email phone organization role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(take);

  const total = await ReliefCenter.countDocuments(filter);

  return {
    centers,
    meta: {
      total,
      page: parseInt(page, 10),
      limit: take,
      pages: Math.ceil(total / take)
    }
  };
};

const getNearbyReliefCenters = async (query = {}, user) => {
  const { longitude, latitude, radius = 50000, centerType, availableOnly } = query;
  const lng = parseFloat(longitude);
  const lat = parseFloat(latitude);
  const maxDistance = parseFloat(radius);

  const filter = {
    isActive: true,
    location: {
      $nearSphere: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: maxDistance
      }
    }
  };

  if (centerType) filter.centerType = centerType;

  if (availableOnly === 'true' || availableOnly === true) {
    filter.status = { $ne: RELIEF_CENTER_STATUS.FULL };
    filter.availableCapacity = { $gt: 0 };
  }

  const centers = await ReliefCenter.find(filter)
    .populate('managedBy', 'name email phone organization role')
    .limit(30);

  const centersWithDistance = centers.map((c) => {
    const obj = c.toObject();
    obj.distanceKm = calculateDistanceKm([lng, lat], c.location?.coordinates);
    return obj;
  });

  return {
    centers: centersWithDistance,
    meta: {
      center: [lng, lat],
      radiusMeters: maxDistance,
      count: centersWithDistance.length
    }
  };
};

const getReliefCenterById = async (id, user) => {
  const center = await ReliefCenter.findOne({ _id: id, isActive: true })
    .populate('managedBy', 'name email phone organization role');

  if (!center) {
    const error = new Error('Relief center not found or deactivated');
    error.statusCode = 404;
    error.code = 'RELIEF_CENTER_NOT_FOUND';
    throw error;
  }

  // Find resources housed in this relief center
  const resources = await Resource.find({ reliefCenter: id, isAvailable: true });

  const centerObj = center.toObject();
  centerObj.housedResources = resources;
  return centerObj;
};

const updateReliefCenter = async (id, user, data) => {
  const center = await ReliefCenter.findOne({ _id: id, isActive: true });
  if (!center) {
    const error = new Error('Relief center not found');
    error.statusCode = 404;
    error.code = 'RELIEF_CENTER_NOT_FOUND';
    throw error;
  }

  const isManager = center.managedBy && center.managedBy.toString() === user._id.toString();
  if (user.role !== ROLES.ADMIN && !isManager) {
    const error = new Error('Unauthorized to update this relief center');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  if (data.name) center.name = data.name.trim();
  if (data.description !== undefined) center.description = data.description.trim();
  if (data.centerType) center.centerType = data.centerType;
  if (data.address) center.address = data.address.trim();
  if (data.contactPhone !== undefined) center.contactPhone = data.contactPhone.trim();
  if (data.contactEmail !== undefined) center.contactEmail = data.contactEmail.trim();
  if (data.operatingHours) center.operatingHours = data.operatingHours.trim();
  if (data.facilities) center.facilities = data.facilities;
  if (data.status) center.status = data.status;

  if (data.capacity !== undefined) {
    if (data.capacity < center.currentOccupancy) {
      const error = new Error(`Capacity cannot be reduced below current occupancy (${center.currentOccupancy})`);
      error.statusCode = 400;
      error.code = 'CAPACITY_BELOW_OCCUPANCY';
      throw error;
    }
    center.capacity = data.capacity;
    center.availableCapacity = Math.max(0, center.capacity - center.currentOccupancy);
  }

  if (data.location && Array.isArray(data.location.coordinates)) {
    center.location = {
      type: 'Point',
      coordinates: data.location.coordinates
    };
  }

  await center.save();
  logger.info(`Relief center ${center._id} updated by user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.RELIEF_CENTER_UPDATED, {
    centerId: center._id,
    name: center.name,
    capacity: center.capacity,
    status: center.status
  });

  return center;
};

const updateCapacity = async (id, user, { currentOccupancy, capacity }) => {
  const center = await ReliefCenter.findOne({ _id: id, isActive: true });
  if (!center) {
    const error = new Error('Relief center not found');
    error.statusCode = 404;
    error.code = 'RELIEF_CENTER_NOT_FOUND';
    throw error;
  }

  const isManager = center.managedBy && center.managedBy.toString() === user._id.toString();
  if (![ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL].includes(user.role) && !isManager) {
    const error = new Error('Unauthorized to update relief center capacity');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  if (capacity !== undefined) {
    center.capacity = capacity;
  }

  if (currentOccupancy !== undefined) {
    if (currentOccupancy > center.capacity) {
      const error = new Error(`Occupancy (${currentOccupancy}) cannot exceed center capacity (${center.capacity})`);
      error.statusCode = 400;
      error.code = 'OCCUPANCY_EXCEEDS_CAPACITY';
      throw error;
    }
    center.currentOccupancy = currentOccupancy;
  }

  center.availableCapacity = Math.max(0, center.capacity - center.currentOccupancy);

  if (center.currentOccupancy >= center.capacity && center.capacity > 0) {
    center.status = RELIEF_CENTER_STATUS.FULL;
  } else if (center.status === RELIEF_CENTER_STATUS.FULL) {
    center.status = RELIEF_CENTER_STATUS.ACTIVE;
  }

  await center.save();

  emitSocketEvent(SOCKET_EVENTS.RELIEF_CENTER_CAPACITY_UPDATED, {
    centerId: center._id,
    capacity: center.capacity,
    currentOccupancy: center.currentOccupancy,
    availableCapacity: center.availableCapacity,
    status: center.status
  });

  return center;
};

const deleteReliefCenter = async (id, user) => {
  const center = await ReliefCenter.findOne({ _id: id, isActive: true });
  if (!center) {
    const error = new Error('Relief center not found');
    error.statusCode = 404;
    error.code = 'RELIEF_CENTER_NOT_FOUND';
    throw error;
  }

  const isManager = center.managedBy && center.managedBy.toString() === user._id.toString();
  if (user.role !== ROLES.ADMIN && !isManager) {
    const error = new Error('Unauthorized to deactivate this relief center');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  center.isActive = false;
  center.status = RELIEF_CENTER_STATUS.INACTIVE;
  await center.save();

  logger.info(`Relief center ${center._id} deactivated by user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.RELIEF_CENTER_UPDATED, {
    centerId: center._id,
    isActive: false,
    status: center.status
  });

  return { id: center._id, deactivated: true };
};

module.exports = {
  createReliefCenter,
  getReliefCenters,
  getNearbyReliefCenters,
  getReliefCenterById,
  updateReliefCenter,
  updateCapacity,
  deleteReliefCenter
};
