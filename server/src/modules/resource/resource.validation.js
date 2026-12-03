const mongoose = require('mongoose');
const { 
  RESOURCE_CATEGORY, 
  RESOURCE_CONDITION, 
  INVENTORY_OPERATION, 
  RESOURCE_ALLOCATION_STATUS 
} = require('../../constants');
const { errorResponse } = require('../../utils/apiResponse');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateCreateResource = (req, res, next) => {
  const { name, category, quantity, unit, minimumStockLevel, condition, reliefCenter, location } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push({ field: 'name', message: 'Resource name is required and must be at least 2 characters long' });
  }

  if (!category || !Object.values(RESOURCE_CATEGORY).includes(category)) {
    errors.push({ 
      field: 'category', 
      message: `Valid category is required. Must be one of: ${Object.values(RESOURCE_CATEGORY).join(', ')}` 
    });
  }

  if (quantity === undefined || typeof quantity !== 'number' || isNaN(quantity) || quantity < 0) {
    errors.push({ field: 'quantity', message: 'Quantity is required and must be a non-negative number' });
  }

  if (!unit || typeof unit !== 'string' || unit.trim().length === 0) {
    errors.push({ field: 'unit', message: 'Unit of measurement is required (e.g. boxes, litres, kits, units)' });
  }

  if (minimumStockLevel !== undefined && (typeof minimumStockLevel !== 'number' || isNaN(minimumStockLevel) || minimumStockLevel < 0)) {
    errors.push({ field: 'minimumStockLevel', message: 'Minimum stock level must be a non-negative number' });
  }

  if (condition && !Object.values(RESOURCE_CONDITION).includes(condition)) {
    errors.push({ 
      field: 'condition', 
      message: `Condition must be one of: ${Object.values(RESOURCE_CONDITION).join(', ')}` 
    });
  }

  if (reliefCenter && !isValidObjectId(reliefCenter)) {
    errors.push({ field: 'reliefCenter', message: 'reliefCenter must be a valid ObjectId' });
  }

  if (location !== undefined && location !== null) {
    if (!Array.isArray(location.coordinates) || location.coordinates.length !== 2) {
      errors.push({ field: 'location.coordinates', message: 'Valid coordinates [longitude, latitude] required' });
    } else {
      const [lng, lat] = location.coordinates;
      if (typeof lng !== 'number' || isNaN(lng) || lng < -180 || lng > 180) {
        errors.push({ field: 'location.coordinates[0]', message: 'Longitude must be between -180 and 180' });
      }
      if (typeof lat !== 'number' || isNaN(lat) || lat < -90 || lat > 90) {
        errors.push({ field: 'location.coordinates[1]', message: 'Latitude must be between -90 and 90' });
      }
    }
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid resource data submitted',
      errors
    });
  }

  next();
};

const validateUpdateResource = (req, res, next) => {
  const { category, quantity, unit, condition, reliefCenter, location } = req.body;
  const errors = [];

  if (category && !Object.values(RESOURCE_CATEGORY).includes(category)) {
    errors.push({ field: 'category', message: 'Invalid category' });
  }

  if (quantity !== undefined && (typeof quantity !== 'number' || isNaN(quantity) || quantity < 0)) {
    errors.push({ field: 'quantity', message: 'Quantity must be a non-negative number' });
  }

  if (unit !== undefined && (typeof unit !== 'string' || unit.trim().length === 0)) {
    errors.push({ field: 'unit', message: 'Unit cannot be empty' });
  }

  if (condition && !Object.values(RESOURCE_CONDITION).includes(condition)) {
    errors.push({ field: 'condition', message: 'Invalid condition' });
  }

  if (reliefCenter && !isValidObjectId(reliefCenter)) {
    errors.push({ field: 'reliefCenter', message: 'Invalid reliefCenter ID' });
  }

  if (location !== undefined && location !== null) {
    if (!Array.isArray(location.coordinates) || location.coordinates.length !== 2) {
      errors.push({ field: 'location.coordinates', message: 'Valid coordinates [longitude, latitude] required' });
    } else {
      const [lng, lat] = location.coordinates;
      if (typeof lng !== 'number' || isNaN(lng) || lng < -180 || lng > 180) {
        errors.push({ field: 'location.coordinates[0]', message: 'Longitude must be between -180 and 180' });
      }
      if (typeof lat !== 'number' || isNaN(lat) || lat < -90 || lat > 90) {
        errors.push({ field: 'location.coordinates[1]', message: 'Latitude must be between -90 and 90' });
      }
    }
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid resource update submitted',
      errors
    });
  }

  next();
};

const validateStockUpdate = (req, res, next) => {
  const { operation, quantity, relatedReliefRequest, relatedReliefCenter } = req.body;
  const errors = [];

  if (!operation || !Object.values(INVENTORY_OPERATION).includes(operation)) {
    errors.push({ 
      field: 'operation', 
      message: `Valid operation is required. Must be one of: ${Object.values(INVENTORY_OPERATION).join(', ')}` 
    });
  }

  if (quantity === undefined || typeof quantity !== 'number' || isNaN(quantity) || quantity <= 0) {
    errors.push({ field: 'quantity', message: 'Quantity delta must be a positive number greater than 0' });
  }

  if (relatedReliefRequest && !isValidObjectId(relatedReliefRequest)) {
    errors.push({ field: 'relatedReliefRequest', message: 'Invalid ReliefRequest ID' });
  }

  if (relatedReliefCenter && !isValidObjectId(relatedReliefCenter)) {
    errors.push({ field: 'relatedReliefCenter', message: 'Invalid ReliefCenter ID' });
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid stock update request',
      errors
    });
  }

  next();
};

const validateAllocateResource = (req, res, next) => {
  const { resourceId, reliefRequestId, quantity, reliefCenterId, volunteerUserId } = req.body;
  const errors = [];

  if (!resourceId || !isValidObjectId(resourceId)) {
    errors.push({ field: 'resourceId', message: 'Valid resource ObjectId is required' });
  }

  if (!reliefRequestId || !isValidObjectId(reliefRequestId)) {
    errors.push({ field: 'reliefRequestId', message: 'Valid reliefRequest ObjectId is required' });
  }

  if (quantity === undefined || typeof quantity !== 'number' || isNaN(quantity) || quantity < 1) {
    errors.push({ field: 'quantity', message: 'Allocated quantity must be at least 1' });
  }

  if (reliefCenterId && !isValidObjectId(reliefCenterId)) {
    errors.push({ field: 'reliefCenterId', message: 'Invalid reliefCenter ObjectId' });
  }

  if (volunteerUserId && !isValidObjectId(volunteerUserId)) {
    errors.push({ field: 'volunteerUserId', message: 'Invalid volunteerUser ObjectId' });
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid resource allocation request',
      errors
    });
  }

  next();
};

const validateUpdateAllocationStatus = (req, res, next) => {
  const { status, assignedVolunteer } = req.body;
  const errors = [];

  if (!status || !Object.values(RESOURCE_ALLOCATION_STATUS).includes(status)) {
    errors.push({ 
      field: 'status', 
      message: `Valid status is required. Must be one of: ${Object.values(RESOURCE_ALLOCATION_STATUS).join(', ')}` 
    });
  }

  if (assignedVolunteer && !isValidObjectId(assignedVolunteer)) {
    errors.push({ field: 'assignedVolunteer', message: 'Invalid volunteer ObjectId' });
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid allocation status update',
      errors
    });
  }

  next();
};

const validateIdParam = (req, res, next) => {
  if (!isValidObjectId(req.params.id)) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'INVALID_ID',
      message: 'Invalid resource ID format'
    });
  }
  next();
};

const validateNearbyQuery = (req, res, next) => {
  const { longitude, latitude, radius } = req.query;
  const errors = [];

  if (longitude === undefined || longitude === '') {
    errors.push({ field: 'longitude', message: 'Longitude query parameter is required' });
  } else {
    const lng = parseFloat(longitude);
    if (isNaN(lng) || lng < -180 || lng > 180) {
      errors.push({ field: 'longitude', message: 'Longitude must be between -180 and 180' });
    }
  }

  if (latitude === undefined || latitude === '') {
    errors.push({ field: 'latitude', message: 'Latitude query parameter is required' });
  } else {
    const lat = parseFloat(latitude);
    if (isNaN(lat) || lat < -90 || lat > 90) {
      errors.push({ field: 'latitude', message: 'Latitude must be between -90 and 90' });
    }
  }

  if (radius !== undefined && radius !== '') {
    const r = parseFloat(radius);
    if (isNaN(r) || r <= 0) {
      errors.push({ field: 'radius', message: 'Radius must be a positive number' });
    }
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid proximity parameters',
      errors
    });
  }

  next();
};

module.exports = {
  validateCreateResource,
  validateUpdateResource,
  validateStockUpdate,
  validateAllocateResource,
  validateUpdateAllocationStatus,
  validateNearbyQuery,
  validateIdParam
};
