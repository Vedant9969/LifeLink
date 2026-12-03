const mongoose = require('mongoose');
const { NOTIFICATION_TYPE, NOTIFICATION_SEVERITY } = require('../../constants');
const { errorResponse } = require('../../utils/apiResponse');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateIdParam = (req, res, next) => {
  if (!isValidObjectId(req.params.id)) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'INVALID_ID',
      message: 'Invalid notification identifier format'
    });
  }
  next();
};

const validateNotificationQuery = (req, res, next) => {
  const { page, limit, severity, type } = req.query;
  const errors = [];

  if (page !== undefined && (isNaN(parseInt(page, 10)) || parseInt(page, 10) < 1)) {
    errors.push({ field: 'page', message: 'Page parameter must be a positive integer' });
  }

  if (limit !== undefined && (isNaN(parseInt(limit, 10)) || parseInt(limit, 10) < 1)) {
    errors.push({ field: 'limit', message: 'Limit parameter must be a positive integer' });
  }

  if (severity && !Object.values(NOTIFICATION_SEVERITY).includes(severity)) {
    errors.push({ 
      field: 'severity', 
      message: `Severity must be one of: ${Object.values(NOTIFICATION_SEVERITY).join(', ')}` 
    });
  }

  if (type && !Object.values(NOTIFICATION_TYPE).includes(type)) {
    errors.push({ 
      field: 'type', 
      message: `Type must be one of: ${Object.values(NOTIFICATION_TYPE).join(', ')}` 
    });
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid notification query parameters',
      errors
    });
  }

  next();
};

module.exports = {
  validateIdParam,
  validateNotificationQuery
};
