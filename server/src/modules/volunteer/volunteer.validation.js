const mongoose = require('mongoose');
const { 
  VOLUNTEER_AVAILABILITY_STATUS, 
  SKILL_CATEGORIES, 
  ASSISTANCE_TYPE 
} = require('../../constants');
const { errorResponse } = require('../../utils/apiResponse');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Validate volunteer profile creation / update
 */
const validateProfileInput = (req, res, next) => {
  const { 
    skills, 
    isAvailable, 
    availabilityStatus, 
    location, 
    address, 
    experience, 
    emergencyContact, 
    preferredAssistanceTypes 
  } = req.body;
  const errors = [];

  // Skills validation
  if (skills !== undefined) {
    if (!Array.isArray(skills)) {
      errors.push({ field: 'skills', message: 'Skills must be an array of skill objects' });
    } else {
      skills.forEach((skill, idx) => {
        if (!skill.name || typeof skill.name !== 'string' || skill.name.trim().length === 0) {
          errors.push({ field: `skills[${idx}].name`, message: 'Skill name is required' });
        }
        if (skill.category && !Object.values(SKILL_CATEGORIES).includes(skill.category)) {
          errors.push({ 
            field: `skills[${idx}].category`, 
            message: `Invalid category. Must be one of: ${Object.values(SKILL_CATEGORIES).join(', ')}` 
          });
        }
        if (skill.proficiency && !['beginner', 'intermediate', 'expert'].includes(skill.proficiency)) {
          errors.push({ 
            field: `skills[${idx}].proficiency`, 
            message: 'Proficiency must be beginner, intermediate, or expert' 
          });
        }
      });
    }
  }

  // isAvailable validation
  if (isAvailable !== undefined && typeof isAvailable !== 'boolean') {
    errors.push({ field: 'isAvailable', message: 'isAvailable must be a boolean' });
  }

  // availabilityStatus validation
  if (availabilityStatus !== undefined && !Object.values(VOLUNTEER_AVAILABILITY_STATUS).includes(availabilityStatus)) {
    errors.push({ 
      field: 'availabilityStatus', 
      message: `Invalid availability status. Must be one of: ${Object.values(VOLUNTEER_AVAILABILITY_STATUS).join(', ')}` 
    });
  }

  // Preferred assistance types
  if (preferredAssistanceTypes !== undefined) {
    if (!Array.isArray(preferredAssistanceTypes)) {
      errors.push({ field: 'preferredAssistanceTypes', message: 'preferredAssistanceTypes must be an array' });
    } else {
      preferredAssistanceTypes.forEach((type, idx) => {
        if (!Object.values(ASSISTANCE_TYPE).includes(type)) {
          errors.push({ 
            field: `preferredAssistanceTypes[${idx}]`, 
            message: `Invalid assistance type '${type}'. Must be one of: ${Object.values(ASSISTANCE_TYPE).join(', ')}` 
          });
        }
      });
    }
  }

  // Coordinates validation if passed
  if (location !== undefined) {
    const coords = location.coordinates;
    if (!Array.isArray(coords) || coords.length !== 2) {
      errors.push({ field: 'location.coordinates', message: 'Coordinates must be an array of [longitude, latitude]' });
    } else {
      const [lng, lat] = coords;
      if (typeof lng !== 'number' || isNaN(lng) || lng < -180 || lng > 180) {
        errors.push({ field: 'location.coordinates[0]', message: 'Longitude must be a number between -180 and 180' });
      }
      if (typeof lat !== 'number' || isNaN(lat) || lat < -90 || lat > 90) {
        errors.push({ field: 'location.coordinates[1]', message: 'Latitude must be a number between -90 and 90' });
      }
    }
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid volunteer profile data submitted',
      errors
    });
  }

  next();
};

/**
 * Validate availability quick toggle
 */
const validateAvailabilityInput = (req, res, next) => {
  const { isAvailable, availabilityStatus } = req.body;
  const errors = [];

  if (isAvailable === undefined && availabilityStatus === undefined) {
    errors.push({ field: 'availability', message: 'Either isAvailable or availabilityStatus must be provided' });
  }

  if (isAvailable !== undefined && typeof isAvailable !== 'boolean') {
    errors.push({ field: 'isAvailable', message: 'isAvailable must be a boolean' });
  }

  if (availabilityStatus !== undefined && !Object.values(VOLUNTEER_AVAILABILITY_STATUS).includes(availabilityStatus)) {
    errors.push({ 
      field: 'availabilityStatus', 
      message: `Invalid availability status. Must be one of: ${Object.values(VOLUNTEER_AVAILABILITY_STATUS).join(', ')}` 
    });
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid availability parameters submitted',
      errors
    });
  }

  next();
};

/**
 * Validate proximity search query parameters
 */
const validateProximityQuery = (req, res, next) => {
  const { longitude, latitude, radius } = req.query;
  const errors = [];

  if (longitude === undefined || longitude === '') {
    errors.push({ field: 'longitude', message: 'Longitude query parameter is required for proximity search' });
  } else {
    const lng = parseFloat(longitude);
    if (isNaN(lng) || lng < -180 || lng > 180) {
      errors.push({ field: 'longitude', message: 'Longitude must be a number between -180 and 180' });
    }
  }

  if (latitude === undefined || latitude === '') {
    errors.push({ field: 'latitude', message: 'Latitude query parameter is required for proximity search' });
  } else {
    const lat = parseFloat(latitude);
    if (isNaN(lat) || lat < -90 || lat > 90) {
      errors.push({ field: 'latitude', message: 'Latitude must be a number between -90 and 90' });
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
      message: 'Invalid proximity search parameters',
      errors
    });
  }

  next();
};

/**
 * Validate ObjectId parameter
 */
const validateIdParam = (req, res, next) => {
  if (!isValidObjectId(req.params.id)) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'INVALID_ID',
      message: 'Invalid volunteer ID format'
    });
  }
  next();
};

module.exports = {
  validateProfileInput,
  validateAvailabilityInput,
  validateProximityQuery,
  validateIdParam
};
