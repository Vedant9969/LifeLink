const Resource = require('./resource.model');
const ResourceAllocation = require('./resourceAllocation.model');
const ReliefRequest = require('../relief/reliefRequest.model');
const ReliefCenter = require('../reliefCenter/reliefCenter.model');
const { 
  ROLES, 
  INVENTORY_OPERATION, 
  RESOURCE_ALLOCATION_STATUS, 
  SOCKET_EVENTS 
} = require('../../constants');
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
  realtimeService.handleResourceEvent(eventName, data).catch((err) => {
    logger.debug(`Realtime resource coordination error: ${err.message}`);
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

/**
 * Register a new disaster relief resource inventory item
 */
const createResource = async (user, data) => {
  if (![ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL].includes(user.role)) {
    const error = new Error(`Role '${user.role}' is not authorized to register inventory resources`);
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  let coordinates = [0, 0];
  if (data.location && Array.isArray(data.location.coordinates)) {
    coordinates = data.location.coordinates;
  } else if (data.reliefCenter) {
    const center = await ReliefCenter.findById(data.reliefCenter);
    if (center && center.location && center.location.coordinates) {
      coordinates = center.location.coordinates;
    }
  }

  const initialQuantity = data.quantity;

  const resourceData = {
    name: data.name.trim(),
    description: data.description ? data.description.trim() : '',
    category: data.category,
    quantity: initialQuantity,
    availableQuantity: initialQuantity,
    reservedQuantity: 0,
    unit: data.unit.trim(),
    minimumStockLevel: data.minimumStockLevel !== undefined ? data.minimumStockLevel : 10,
    condition: data.condition || 'new',
    source: data.source ? data.source.trim() : 'Relief Operations Donation',
    reliefCenter: data.reliefCenter || null,
    location: {
      type: 'Point',
      coordinates
    },
    createdBy: user._id,
    isAvailable: initialQuantity > 0,
    transactionHistory: [
      {
        operation: INVENTORY_OPERATION.STOCK_ADDED,
        quantity: initialQuantity,
        previousQuantity: 0,
        newQuantity: initialQuantity,
        performedBy: user._id,
        relatedReliefCenter: data.reliefCenter || null,
        notes: 'Initial stock intake'
      }
    ]
  };

  const resource = new Resource(resourceData);
  await resource.save();

  logger.info(`Resource registered: "${resource.name}" (${resource.category}, qty: ${resource.quantity} ${resource.unit}) by user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.RESOURCE_UPDATED, {
    resourceId: resource._id,
    name: resource.name,
    category: resource.category,
    quantity: resource.quantity,
    availableQuantity: resource.availableQuantity,
    unit: resource.unit
  });

  return resource;
};

/**
 * Get all resources with search, filtering, and pagination
 */
const getResources = async (query = {}, user) => {
  const { category, isAvailable, lowStock, reliefCenter, condition, search, page = 1, limit = 20 } = query;
  const filter = {};

  if (category) filter.category = category;
  if (condition) filter.condition = condition;
  if (reliefCenter) filter.reliefCenter = reliefCenter;

  if (isAvailable !== undefined) {
    filter.isAvailable = isAvailable === 'true' || isAvailable === true;
  }

  if (lowStock === 'true' || lowStock === true) {
    filter.$expr = { $lte: ['$availableQuantity', '$minimumStockLevel'] };
  }

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { unit: { $regex: search, $options: 'i' } }
    ];
  }

  const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.max(1, parseInt(limit, 10));
  const take = Math.min(100, Math.max(1, parseInt(limit, 10)));

  const resources = await Resource.find(filter)
    .populate('createdBy', 'name email phone organization role')
    .populate('reliefCenter', 'name address location contactPhone centerType status')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(take);

  const total = await Resource.countDocuments(filter);

  return {
    resources,
    meta: {
      total,
      page: parseInt(page, 10),
      limit: take,
      pages: Math.ceil(total / take)
    }
  };
};

/**
 * Get details of a single resource item
 */
const getResourceById = async (id, user) => {
  const resource = await Resource.findById(id)
    .populate('createdBy', 'name email phone organization role')
    .populate('reliefCenter', 'name address location contactPhone centerType status capacity currentOccupancy')
    .populate('transactionHistory.performedBy', 'name email organization role');

  if (!resource) {
    const error = new Error('Resource not found');
    error.statusCode = 404;
    error.code = 'RESOURCE_NOT_FOUND';
    throw error;
  }

  return resource;
};

/**
 * Update general resource metadata
 */
const updateResource = async (id, user, data) => {
  const resource = await Resource.findById(id);
  if (!resource) {
    const error = new Error('Resource not found');
    error.statusCode = 404;
    error.code = 'RESOURCE_NOT_FOUND';
    throw error;
  }

  const isOwner = resource.createdBy && resource.createdBy.toString() === user._id.toString();
  if (user.role !== ROLES.ADMIN && !isOwner) {
    const error = new Error('Unauthorized to update this resource');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  if (data.name) resource.name = data.name.trim();
  if (data.description !== undefined) resource.description = data.description.trim();
  if (data.category) resource.category = data.category;
  if (data.unit) resource.unit = data.unit.trim();
  if (data.condition) resource.condition = data.condition;
  if (data.source !== undefined) resource.source = data.source.trim();
  if (data.minimumStockLevel !== undefined) resource.minimumStockLevel = data.minimumStockLevel;
  if (data.reliefCenter !== undefined) resource.reliefCenter = data.reliefCenter || null;

  if (data.location && Array.isArray(data.location.coordinates)) {
    resource.location = {
      type: 'Point',
      coordinates: data.location.coordinates
    };
  }

  // If direct total quantity edit is submitted
  if (data.quantity !== undefined && data.quantity !== resource.quantity) {
    const diff = data.quantity - resource.quantity;
    const newAvailable = resource.availableQuantity + diff;

    if (newAvailable < 0) {
      const error = new Error(`Cannot decrease total quantity below reserved quantity (${resource.reservedQuantity})`);
      error.statusCode = 400;
      error.code = 'INVALID_STOCK_ADJUSTMENT';
      throw error;
    }

    resource.transactionHistory.push({
      operation: INVENTORY_OPERATION.STOCK_ADJUSTED,
      quantity: Math.abs(diff),
      previousQuantity: resource.quantity,
      newQuantity: data.quantity,
      performedBy: user._id,
      notes: `Direct manual stock quantity change: ${diff > 0 ? '+' : ''}${diff}`
    });

    resource.quantity = data.quantity;
    resource.availableQuantity = newAvailable;
    resource.isAvailable = resource.availableQuantity > 0;
  }

  await resource.save();
  logger.info(`Resource ${resource._id} updated by user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.RESOURCE_UPDATED, {
    resourceId: resource._id,
    name: resource.name,
    quantity: resource.quantity,
    availableQuantity: resource.availableQuantity,
    reservedQuantity: resource.reservedQuantity
  });

  return resource;
};

/**
 * Perform safe atomic inventory stock operations
 */
const updateStock = async (id, user, { operation, quantity, notes, relatedReliefRequest, relatedReliefCenter }) => {
  if (![ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL].includes(user.role)) {
    const error = new Error(`Role '${user.role}' is not authorized to modify stock levels`);
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  const resource = await Resource.findById(id);
  if (!resource) {
    const error = new Error('Resource not found');
    error.statusCode = 404;
    error.code = 'RESOURCE_NOT_FOUND';
    throw error;
  }

  const previousQuantity = resource.quantity;
  let newQuantity = resource.quantity;

  switch (operation) {
    case INVENTORY_OPERATION.STOCK_ADDED:
      resource.quantity += quantity;
      resource.availableQuantity += quantity;
      newQuantity = resource.quantity;
      break;

    case INVENTORY_OPERATION.STOCK_RESERVED:
      if (resource.availableQuantity < quantity) {
        const error = new Error(`Insufficient available stock (${resource.availableQuantity} available, requested ${quantity})`);
        error.statusCode = 400;
        error.code = 'INSUFFICIENT_STOCK';
        throw error;
      }
      resource.availableQuantity -= quantity;
      resource.reservedQuantity += quantity;
      break;

    case INVENTORY_OPERATION.RESERVATION_RELEASED:
      if (resource.reservedQuantity < quantity) {
        const error = new Error(`Cannot release more stock (${quantity}) than currently reserved (${resource.reservedQuantity})`);
        error.statusCode = 400;
        error.code = 'INVALID_RELEASE_QUANTITY';
        throw error;
      }
      resource.reservedQuantity -= quantity;
      resource.availableQuantity += quantity;
      break;

    case INVENTORY_OPERATION.STOCK_DISTRIBUTED:
      if (resource.reservedQuantity >= quantity) {
        resource.reservedQuantity -= quantity;
        resource.quantity -= quantity;
      } else if (resource.availableQuantity >= quantity) {
        resource.availableQuantity -= quantity;
        resource.quantity -= quantity;
      } else {
        const error = new Error(`Insufficient stock to distribute (${resource.quantity} total, requested ${quantity})`);
        error.statusCode = 400;
        error.code = 'INSUFFICIENT_STOCK';
        throw error;
      }
      newQuantity = resource.quantity;
      break;

    case INVENTORY_OPERATION.STOCK_ADJUSTED:
      if (resource.availableQuantity < quantity) {
        const error = new Error(`Cannot deduct more than available stock (${resource.availableQuantity} available)`);
        error.statusCode = 400;
        error.code = 'INSUFFICIENT_STOCK';
        throw error;
      }
      resource.availableQuantity -= quantity;
      resource.quantity -= quantity;
      newQuantity = resource.quantity;
      break;

    default: {
      const error = new Error(`Unsupported inventory operation: ${operation}`);
      error.statusCode = 400;
      error.code = 'INVALID_OPERATION';
      throw error;
    }
  }

  resource.isAvailable = resource.availableQuantity > 0;

  resource.transactionHistory.push({
    operation,
    quantity,
    previousQuantity,
    newQuantity,
    performedBy: user._id,
    relatedReliefRequest: relatedReliefRequest || null,
    relatedReliefCenter: relatedReliefCenter || resource.reliefCenter || null,
    notes: notes ? notes.trim() : ''
  });

  await resource.save();

  logger.info(`Stock updated for resource ${resource._id} (${operation}: ${quantity} ${resource.unit}) by user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.RESOURCE_STOCK_UPDATED, {
    resourceId: resource._id,
    operation,
    delta: quantity,
    quantity: resource.quantity,
    availableQuantity: resource.availableQuantity,
    reservedQuantity: resource.reservedQuantity,
    minimumStockLevel: resource.minimumStockLevel
  });

  return resource;
};

/**
 * Proximity search for resources using 2dsphere index
 */
const getNearbyResources = async (query = {}, user) => {
  const { longitude, latitude, radius = 50000, category, availableOnly } = query;
  const lng = parseFloat(longitude);
  const lat = parseFloat(latitude);
  const maxDistance = parseFloat(radius);

  const filter = {
    isAvailable: true,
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

  if (category) filter.category = category;
  if (availableOnly === 'true' || availableOnly === true) {
    filter.availableQuantity = { $gt: 0 };
  }

  const resources = await Resource.find(filter)
    .populate('createdBy', 'name email organization role')
    .populate('reliefCenter', 'name address location contactPhone centerType')
    .limit(30);

  const resourcesWithDistance = resources.map((r) => {
    const obj = r.toObject();
    obj.distanceKm = calculateDistanceKm([lng, lat], r.location?.coordinates);
    return obj;
  });

  return {
    resources: resourcesWithDistance,
    meta: {
      center: [lng, lat],
      radiusMeters: maxDistance,
      count: resourcesWithDistance.length
    }
  };
};

/**
 * Allocate a resource to a verified relief request
 */
const allocateResource = async (user, { resourceId, reliefRequestId, quantity, reliefCenterId, volunteerUserId, notes }) => {
  if (![ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL].includes(user.role)) {
    const error = new Error(`Role '${user.role}' is not authorized to allocate resources`);
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  const resource = await Resource.findById(resourceId);
  if (!resource) {
    const error = new Error('Resource not found');
    error.statusCode = 404;
    error.code = 'RESOURCE_NOT_FOUND';
    throw error;
  }

  if (resource.availableQuantity < quantity) {
    const error = new Error(`Insufficient available stock (${resource.availableQuantity} available, requested ${quantity})`);
    error.statusCode = 400;
    error.code = 'INSUFFICIENT_STOCK';
    throw error;
  }

  const reliefRequest = await ReliefRequest.findById(reliefRequestId);
  if (!reliefRequest) {
    const error = new Error('Relief request not found');
    error.statusCode = 404;
    error.code = 'RELIEF_REQUEST_NOT_FOUND';
    throw error;
  }

  // Reserve the stock
  resource.availableQuantity -= quantity;
  resource.reservedQuantity += quantity;
  resource.isAvailable = resource.availableQuantity > 0;

  resource.transactionHistory.push({
    operation: INVENTORY_OPERATION.STOCK_RESERVED,
    quantity,
    previousQuantity: resource.quantity,
    newQuantity: resource.quantity,
    performedBy: user._id,
    relatedReliefRequest: reliefRequestId,
    relatedReliefCenter: reliefCenterId || resource.reliefCenter || null,
    notes: notes ? notes.trim() : `Allocated to Relief Request ${reliefRequestId}`
  });

  await resource.save();

  // Create ResourceAllocation record
  const allocation = new ResourceAllocation({
    resource: resource._id,
    reliefRequest: reliefRequestId,
    quantity,
    allocatedBy: user._id,
    reliefCenter: reliefCenterId || resource.reliefCenter || null,
    assignedVolunteer: volunteerUserId || null,
    status: RESOURCE_ALLOCATION_STATUS.RESERVED,
    notes: notes ? notes.trim() : ''
  });

  await allocation.save();

  const populated = await ResourceAllocation.findById(allocation._id)
    .populate('resource', 'name category unit condition')
    .populate('reliefRequest', 'title priority status requestedItems location')
    .populate('allocatedBy', 'name email organization role')
    .populate('assignedVolunteer', 'name email phone')
    .populate('reliefCenter', 'name address location contactPhone');

  logger.info(`Resource ${resource._id} allocated (${quantity} ${resource.unit}) to relief request ${reliefRequestId} by user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.RESOURCE_ALLOCATED, {
    allocationId: allocation._id,
    resourceId: resource._id,
    reliefRequestId,
    quantity,
    status: allocation.status
  });

  return populated;
};

/**
 * Update the lifecycle status of a resource allocation (reserved -> dispatched -> delivered / cancelled)
 */
const updateAllocationStatus = async (allocationId, user, { status, assignedVolunteer, notes }) => {
  const allocation = await ResourceAllocation.findById(allocationId).populate('resource');
  if (!allocation) {
    const error = new Error('Resource allocation not found');
    error.statusCode = 404;
    error.code = 'ALLOCATION_NOT_FOUND';
    throw error;
  }

  const isAssignedVolunteer = allocation.assignedVolunteer && allocation.assignedVolunteer.toString() === user._id.toString();
  const isManager = [ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL].includes(user.role);

  if (!isManager && !isAssignedVolunteer) {
    const error = new Error('Unauthorized to update this resource allocation');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  // If volunteer is updating, allow status changes only to dispatched or delivered
  if (isAssignedVolunteer && !isManager) {
    if (![RESOURCE_ALLOCATION_STATUS.DISPATCHED, RESOURCE_ALLOCATION_STATUS.DELIVERED].includes(status)) {
      const error = new Error('Volunteers may only advance status to dispatched or delivered');
      error.statusCode = 403;
      error.code = 'FORBIDDEN_ROLE';
      throw error;
    }
  }

  const previousStatus = allocation.status;
  const resource = await Resource.findById(allocation.resource._id || allocation.resource);

  // Transition to DELIVERED: Stock is distributed and taken off the books
  if (status === RESOURCE_ALLOCATION_STATUS.DELIVERED && previousStatus !== RESOURCE_ALLOCATION_STATUS.DELIVERED) {
    if (resource) {
      resource.reservedQuantity = Math.max(0, resource.reservedQuantity - allocation.quantity);
      resource.quantity = Math.max(0, resource.quantity - allocation.quantity);
      resource.isAvailable = resource.availableQuantity > 0;

      resource.transactionHistory.push({
        operation: INVENTORY_OPERATION.STOCK_DISTRIBUTED,
        quantity: allocation.quantity,
        previousQuantity: resource.quantity + allocation.quantity,
        newQuantity: resource.quantity,
        performedBy: user._id,
        relatedReliefRequest: allocation.reliefRequest,
        relatedReliefCenter: allocation.reliefCenter,
        notes: notes ? notes.trim() : `Delivered to recipient for request ${allocation.reliefRequest}`
      });

      await resource.save();

      emitSocketEvent(SOCKET_EVENTS.RESOURCE_DISTRIBUTED, {
        allocationId: allocation._id,
        resourceId: resource._id,
        quantity: allocation.quantity
      });
    }
  }

  // Transition to CANCELLED: Stock reservation is released back to available
  if (status === RESOURCE_ALLOCATION_STATUS.CANCELLED && previousStatus !== RESOURCE_ALLOCATION_STATUS.CANCELLED) {
    if (resource) {
      resource.reservedQuantity = Math.max(0, resource.reservedQuantity - allocation.quantity);
      resource.availableQuantity += allocation.quantity;
      resource.isAvailable = resource.availableQuantity > 0;

      resource.transactionHistory.push({
        operation: INVENTORY_OPERATION.RESERVATION_RELEASED,
        quantity: allocation.quantity,
        previousQuantity: resource.quantity,
        newQuantity: resource.quantity,
        performedBy: user._id,
        relatedReliefRequest: allocation.reliefRequest,
        notes: notes ? notes.trim() : `Allocation cancelled. Reserved stock released back to inventory.`
      });

      await resource.save();
    }
  }

  allocation.status = status;
  if (assignedVolunteer !== undefined) {
    allocation.assignedVolunteer = assignedVolunteer || null;
  }
  if (notes) {
    allocation.notes = notes.trim();
  }

  await allocation.save();

  logger.info(`Allocation ${allocation._id} status updated from ${previousStatus} to ${status} by user ${user._id}`);

  const populated = await ResourceAllocation.findById(allocation._id)
    .populate('resource', 'name category unit condition')
    .populate('reliefRequest', 'title priority status requestedItems location')
    .populate('allocatedBy', 'name email organization role')
    .populate('assignedVolunteer', 'name email phone')
    .populate('reliefCenter', 'name address location contactPhone');

  return populated;
};

/**
 * Get all resource allocations for a relief request
 */
const getAllocationsByRequest = async (reliefRequestId, user) => {
  const allocations = await ResourceAllocation.find({ reliefRequest: reliefRequestId })
    .populate('resource', 'name category unit condition availableQuantity')
    .populate('allocatedBy', 'name email organization role')
    .populate('assignedVolunteer', 'name email phone')
    .populate('reliefCenter', 'name address location contactPhone')
    .sort({ createdAt: -1 });

  return allocations;
};

/**
 * Soft delete / deactivate a resource
 */
const deleteResource = async (id, user) => {
  const resource = await Resource.findById(id);
  if (!resource) {
    const error = new Error('Resource not found');
    error.statusCode = 404;
    error.code = 'RESOURCE_NOT_FOUND';
    throw error;
  }

  const isOwner = resource.createdBy && resource.createdBy.toString() === user._id.toString();
  if (user.role !== ROLES.ADMIN && !isOwner) {
    const error = new Error('Unauthorized to deactivate this resource');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  if (resource.reservedQuantity > 0) {
    const error = new Error(`Cannot deactivate resource with active reservations (${resource.reservedQuantity} reserved)`);
    error.statusCode = 400;
    error.code = 'ACTIVE_RESERVATIONS_EXIST';
    throw error;
  }

  resource.isAvailable = false;
  resource.availableQuantity = 0;
  await resource.save();

  logger.info(`Resource ${resource._id} deactivated by user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.RESOURCE_UPDATED, {
    resourceId: resource._id,
    isAvailable: false
  });

  return { id: resource._id, deactivated: true };
};

module.exports = {
  createResource,
  getResources,
  getResourceById,
  updateResource,
  updateStock,
  getNearbyResources,
  allocateResource,
  updateAllocationStatus,
  getAllocationsByRequest,
  deleteResource
};
