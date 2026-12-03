const mongoose = require('mongoose');
const { RELIEF_CENTER_TYPE, RELIEF_CENTER_STATUS } = require('../../constants');
const { errorResponse } = require('../../utils/apiResponse');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateCreateReliefCenter = (req, res, next) => {
  const { name, centerType, address, location, capacity, currentOccupancy, status } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 3) {
    errors.push({ field: 'name', message: 'Name is required and must be at least 3 characters long' });
  }

  if (centerType && !Object.values(RELIEF_CENTER_TYPE).includes(centerType)) {
    errors.push({ 
      field: 'centerType', 
      message: `Invalid center type. Must be one of: ${Object.values(RELIEF_CENTER_TYPE).join(', ')}` 
    });
  }

  if (!address || typeof address !== 'string' || address.trim().length === 0) {
    errors.push({ field: 'address', message: 'Physical address is required' });
  }

  if (capacity === undefined || typeof capacity !== 'number' || isNaN(capacity) || capacity < 0) {
    errors.push({ field: 'capacity', message: 'Capacity must be a non-negative number' });
  }

  if (currentOccupancy !== undefined) {
    if (typeof currentOccupancy !== 'number' || isNaN(currentOccupancy) || currentOccupancy < 0) {
      errors.push({ field: 'currentOccupancy', message: 'Current occupancy must be a non-negative number' });
    } else if (capacity !== undefined && currentOccupancy > capacity) {
      errors.push({ field: 'currentOccupancy', message: 'Current occupancy cannot exceed capacity' });
    }
  }

  if (status && !Object.values(RELIEF_CENTER_STATUS).includes(status)) {
    errors.push({ 
      field: 'status', 
      message: `Invalid status. Must be one of: ${Object.values(RELIEF_CENTER_STATUS).join(', ')}` 
    });
  }

  // Location coordinates validation
  if (!location || !Array.isArray(location.coordinates) || location.coordinates.length !== 2) {
    errors.push({ field: 'location.coordinates', message: 'Valid GeoJSON coordinates [longitude, latitude] are required' });
  } else {
    const [lng, lat] = location.coordinates;
    if (typeof lng !== 'number' || isNaN(lng) || lng < -180 || lng > 180) {
      errors.push({ field: 'location.coordinates[0]', message: 'Longitude must be between -180 and 180' });
    }
    if (typeof lat !== 'number' || isNaN(lat) || lat < -90 || lat > 90) {
      errors.push({ field: 'location.coordinates[1]', message: 'Latitude must be between -90 and 90' });
    }
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid relief center data submitted',
      errors
    });
  }

  next();
};

const validateUpdateReliefCenter = (req, res, next) => {
  const { centerType, capacity, currentOccupancy, status, location } = req.body;
  const errors = [];

  if (centerType && !Object.values(RELIEF_CENTER_TYPE).includes(centerType)) {
    errors.push({ field: 'centerType', message: 'Invalid center type' });
  }

  if (capacity !== undefined && (typeof capacity !== 'number' || isNaN(capacity) || capacity < 0)) {
    errors.push({ field: 'capacity', message: 'Capacity must be a non-negative number' });
  }

  if (currentOccupancy !== undefined && (typeof currentOccupancy !== 'number' || isNaN(currentOccupancy) || currentOccupancy < 0)) {
    errors.push({ field: 'currentOccupancy', message: 'Current occupancy must be a non-negative number' });
  }

  if (status && !Object.values(RELIEF_CENTER_STATUS).includes(status)) {
    errors.push({ field: 'status', message: 'Invalid center status' });
  }

  if (location !== undefined) {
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
      message: 'Invalid relief center update submitted',
      errors
    });
  }

  next();
};

const validateCapacityUpdate = (req, res, next) => {
  const { currentOccupancy, capacity } = req.body;
  const errors = [];

  if (currentOccupancy === undefined && capacity === undefined) {
    errors.push({ field: 'capacity', message: 'Either currentOccupancy or capacity must be provided' });
  }

  if (currentOccupancy !== undefined && (typeof currentOccupancy !== 'number' || isNaN(currentOccupancy) || currentOccupancy < 0)) {
    errors.push({ field: 'currentOccupancy', message: 'currentOccupancy must be a non-negative number' });
  }

  if (capacity !== undefined && (typeof capacity !== 'number' || isNaN(capacity) || capacity < 0)) {
    errors.push({ field: 'capacity', message: 'capacity must be a non-negative number' });
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid capacity update data',
      errors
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

const validateIdParam = (req, res, next) => {
  if (!isValidObjectId(req.params.id)) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'INVALID_ID',
      message: 'Invalid relief center ID format'
    });
  }
  next();
};

module.exports = {
  validateCreateReliefCenter,
  validateUpdateReliefCenter,
  validateCapacityUpdate,
  validateNearbyQuery,
  validateIdParam
};
