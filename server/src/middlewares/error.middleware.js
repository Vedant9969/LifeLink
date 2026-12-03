const logger = require('../config/logger');
const { errorResponse } = require('../utils/apiResponse');

const notFoundHandler = (req, res, next) => {
  return errorResponse(res, {
    statusCode: 404,
    code: 'ROUTE_NOT_FOUND',
    message: `Resource not found: ${req.method} ${req.originalUrl}`
  });
};

const globalErrorHandler = (err, req, res, next) => {
  logger.error(`Unhandled Error: ${err.message}`, { stack: err.stack, path: req.path });

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message
    }));
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid input data',
      details
    });
  }

  // Mongoose bad ObjectId (CastError)
  if (err.name === 'CastError') {
    return errorResponse(res, {
      statusCode: 400,
      code: 'INVALID_ID',
      message: `Invalid identifier: ${err.value}`
    });
  }

  // Mongoose duplicate key error (11000)
  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue);
    return errorResponse(res, {
      statusCode: 409,
      code: 'DUPLICATE_KEY_ERROR',
      message: `Duplicate value entered for: ${fields.join(', ')}`
    });
  }

  // JWT error
  if (err.name === 'JsonWebTokenError') {
    return errorResponse(res, {
      statusCode: 401,
      code: 'INVALID_TOKEN',
      message: 'Invalid authorization token'
    });
  }

  // TokenExpiredError
  if (err.name === 'TokenExpiredError') {
    return errorResponse(res, {
      statusCode: 401,
      code: 'TOKEN_EXPIRED',
      message: 'Authorization token has expired'
    });
  }

  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' && statusCode === 500
    ? 'Internal Server Error'
    : err.message || 'Internal Server Error';

  return errorResponse(res, {
    statusCode,
    code: err.code || 'SERVER_ERROR',
    message
  });
};

module.exports = {
  notFoundHandler,
  globalErrorHandler
};
