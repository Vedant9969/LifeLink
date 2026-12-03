const mongoose = require('mongoose');
const { RELIEF_PRIORITY, RELIEF_REQUEST_STATUS, ASSISTANCE_TYPE } = require('../../constants');
const { errorResponse } = require('../../utils/apiResponse');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateCreateReliefRequest = (req, res, next) => {
  const { emergencyId, title, description, assistanceType, priority, requestedItems } = req.body;
  const errors = [];

  if (!emergencyId || !isValidObjectId(emergencyId)) {
    errors.push({ field: 'emergencyId', message: 'A valid emergency incident ObjectId reference is required' });
  }

  if (!title || typeof title !== 'string' || title.trim().length < 3) {
    errors.push({ field: 'title', message: 'Title is required and must be at least 3 characters long' });
  }

  if (!description || typeof description !== 'string' || description.trim().length < 5) {
    errors.push({ field: 'description', message: 'Description is required and must be at least 5 characters long' });
  }

  if (!assistanceType || !Object.values(ASSISTANCE_TYPE).includes(assistanceType)) {
    errors.push({
      field: 'assistanceType',
      message: `Invalid assistanceType. Must be one of: ${Object.values(ASSISTANCE_TYPE).join(', ')}`
    });
  }

  if (priority && !Object.values(RELIEF_PRIORITY).includes(priority)) {
    errors.push({
      field: 'priority',
      message: `Invalid priority. Must be one of: ${Object.values(RELIEF_PRIORITY).join(', ')}`
    });
  }

  if (requestedItems !== undefined) {
    if (!Array.isArray(requestedItems)) {
      errors.push({ field: 'requestedItems', message: 'requestedItems must be an array of resource objects' });
    } else {
      requestedItems.forEach((item, index) => {
        if (!item.name || typeof item.name !== 'string' || item.name.trim().length === 0) {
          errors.push({ field: `requestedItems[${index}].name`, message: 'Resource name is required' });
        }
        if (!item.category || !Object.values(ASSISTANCE_TYPE).includes(item.category)) {
          errors.push({ field: `requestedItems[${index}].category`, message: 'Valid resource category is required' });
        }
        if (item.quantity === undefined || typeof item.quantity !== 'number' || isNaN(item.quantity) || item.quantity < 1) {
          errors.push({ field: `requestedItems[${index}].quantity`, message: 'Quantity must be a positive number >= 1' });
        }
        if (!item.unit || typeof item.unit !== 'string' || item.unit.trim().length === 0) {
          errors.push({ field: `requestedItems[${index}].unit`, message: 'Unit of measurement is required' });
        }
      });
    }
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Relief request validation failed',
      details: errors
    });
  }

  next();
};

const validateUpdateReliefRequest = (req, res, next) => {
  const { title, description, assistanceType, priority, requestedItems } = req.body;
  const errors = [];

  if (title !== undefined && (typeof title !== 'string' || title.trim().length < 3)) {
    errors.push({ field: 'title', message: 'Title must be at least 3 characters long' });
  }

  if (description !== undefined && (typeof description !== 'string' || description.trim().length < 5)) {
    errors.push({ field: 'description', message: 'Description must be at least 5 characters long' });
  }

  if (assistanceType !== undefined && !Object.values(ASSISTANCE_TYPE).includes(assistanceType)) {
    errors.push({
      field: 'assistanceType',
      message: `Invalid assistanceType. Must be one of: ${Object.values(ASSISTANCE_TYPE).join(', ')}`
    });
  }

  if (priority !== undefined && !Object.values(RELIEF_PRIORITY).includes(priority)) {
    errors.push({
      field: 'priority',
      message: `Invalid priority. Must be one of: ${Object.values(RELIEF_PRIORITY).join(', ')}`
    });
  }

  if (requestedItems !== undefined && !Array.isArray(requestedItems)) {
    errors.push({ field: 'requestedItems', message: 'requestedItems must be an array' });
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Relief request update validation failed',
      details: errors
    });
  }

  next();
};

const validateStatusUpdate = (req, res, next) => {
  const { status, assignedTo } = req.body;
  const errors = [];

  if (!status || !Object.values(RELIEF_REQUEST_STATUS).includes(status)) {
    errors.push({
      field: 'status',
      message: `Invalid status. Must be one of: ${Object.values(RELIEF_REQUEST_STATUS).join(', ')}`
    });
  }

  if (assignedTo && !isValidObjectId(assignedTo)) {
    errors.push({ field: 'assignedTo', message: 'assignedTo must be a valid User ObjectId' });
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
  validateCreateReliefRequest,
  validateUpdateReliefRequest,
  validateStatusUpdate
};
