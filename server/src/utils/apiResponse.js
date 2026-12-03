/**
 * Standardized API Response Utilities
 */

const successResponse = (res, { statusCode = 200, message = 'Success', data = null, meta = null }) => {
  const payload = {
    success: true,
    statusCode,
    message,
    data
  };

  if (meta) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
};

const errorResponse = (res, { statusCode = 500, message = 'Internal Server Error', code = 'SERVER_ERROR', details = null }) => {
  const payload = {
    success: false,
    statusCode,
    error: {
      code,
      message,
      ...(details ? { details } : {})
    }
  };

  return res.status(statusCode).json(payload);
};

module.exports = {
  successResponse,
  errorResponse
};
