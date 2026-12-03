const { EMERGENCY_SEVERITY, EMERGENCY_STATUS, EMERGENCY_TYPE } = require('../../constants');
const { errorResponse } = require('../../utils/apiResponse');

const validateCoordinates = (coords) => {
  if (!Array.isArray(coords) || coords.length !== 2) {
    return 'Coordinates must be an array of [longitude, latitude]';
  }
  const [lng, lat] = coords;
  if (typeof lng !== 'number' || typeof lat !== 'number' || isNaN(lng) || isNaN(lat)) {
    return 'Coordinates must be numeric values';
  }
  if (lng < -180 || lng > 180) {
    return 'Longitude must be between -180 and 180 degrees';
  }
  if (lat < -90 || lat > 90) {
    return 'Latitude must be between -90 and 90 degrees';
  }
  return null;
};

const validateCreateEmergency = (req, res, next) => {
  const { title, description, emergencyType, severity, location, peopleAffected } = req.body;
  const errors = [];

  if (!title || typeof title !== 'string' || title.trim().length < 3) {
    errors.push({ field: 'title', message: 'Title is required and must be at least 3 characters long' });
  }

  if (!description || typeof description !== 'string' || description.trim().length < 5) {
    errors.push({ field: 'description', message: 'Description is required and must be at least 5 characters long' });
  }

  if (!emergencyType || !Object.values(EMERGENCY_TYPE).includes(emergencyType)) {
    errors.push({
      field: 'emergencyType',
      message: `Invalid emergencyType. Must be one of: ${Object.values(EMERGENCY_TYPE).join(', ')}`
    });
  }

  if (severity && !Object.values(EMERGENCY_SEVERITY).includes(severity)) {
    errors.push({
      field: 'severity',
      message: `Invalid severity. Must be one of: ${Object.values(EMERGENCY_SEVERITY).join(', ')}`
    });
  }

  if (!location || typeof location !== 'object') {
    errors.push({ field: 'location', message: 'Location object is required' });
  } else {
    const coordErr = validateCoordinates(location.coordinates);
    if (coordErr) {
      errors.push({ field: 'location.coordinates', message: coordErr });
    }
  }

  if (peopleAffected !== undefined && (!Number.isInteger(Number(peopleAffected)) || Number(peopleAffected) < 1)) {
    errors.push({ field: 'peopleAffected', message: 'peopleAffected must be a positive integer greater than or equal to 1' });
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Emergency validation failed',
      details: errors
    });
  }

  next();
};

const validateUpdateEmergency = (req, res, next) => {
  const { title, description, emergencyType, severity, location, peopleAffected } = req.body;
  const errors = [];

  if (title !== undefined && (typeof title !== 'string' || title.trim().length < 3)) {
    errors.push({ field: 'title', message: 'Title must be at least 3 characters long' });
  }

  if (description !== undefined && (typeof description !== 'string' || description.trim().length < 5)) {
    errors.push({ field: 'description', message: 'Description must be at least 5 characters long' });
  }

  if (emergencyType !== undefined && !Object.values(EMERGENCY_TYPE).includes(emergencyType)) {
    errors.push({
      field: 'emergencyType',
      message: `Invalid emergencyType. Must be one of: ${Object.values(EMERGENCY_TYPE).join(', ')}`
    });
  }

  if (severity !== undefined && !Object.values(EMERGENCY_SEVERITY).includes(severity)) {
    errors.push({
      field: 'severity',
      message: `Invalid severity. Must be one of: ${Object.values(EMERGENCY_SEVERITY).join(', ')}`
    });
  }

  if (location !== undefined) {
    if (!location || typeof location !== 'object') {
      errors.push({ field: 'location', message: 'Location must be an object with coordinates' });
    } else {
      const coordErr = validateCoordinates(location.coordinates);
      if (coordErr) {
        errors.push({ field: 'location.coordinates', message: coordErr });
      }
    }
  }

  if (peopleAffected !== undefined && (!Number.isInteger(Number(peopleAffected)) || Number(peopleAffected) < 1)) {
    errors.push({ field: 'peopleAffected', message: 'peopleAffected must be a positive integer >= 1' });
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Emergency update validation failed',
      details: errors
    });
  }

  next();
};

const validateStatusUpdate = (req, res, next) => {
  const { status } = req.body;
  const errors = [];

  if (!status || !Object.values(EMERGENCY_STATUS).includes(status)) {
    errors.push({
      field: 'status',
      message: `Invalid status. Must be one of: ${Object.values(EMERGENCY_STATUS).join(', ')}`
    });
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Status update validation failed',
      details: errors
    });
  }

  next();
};

module.exports = {
  validateCreateEmergency,
  validateUpdateEmergency,
  validateStatusUpdate
};
