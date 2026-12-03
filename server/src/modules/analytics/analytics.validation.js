const { errorResponse } = require('../../utils/apiResponse');

/**
 * Validate date range query parameters
 */
const validateDateRange = (req, res, next) => {
  const { from, to } = req.query;

  if (from) {
    const fromDate = new Date(from);
    if (isNaN(fromDate.getTime())) {
      return errorResponse(res, {
        statusCode: 400,
        code: 'INVALID_DATE_FORMAT',
        message: 'Invalid "from" date format. Must be a valid ISO-8601 date string.'
      });
    }
  }

  if (to) {
    const toDate = new Date(to);
    if (isNaN(toDate.getTime())) {
      return errorResponse(res, {
        statusCode: 400,
        code: 'INVALID_DATE_FORMAT',
        message: 'Invalid "to" date format. Must be a valid ISO-8601 date string.'
      });
    }
  }

  if (from && to) {
    if (new Date(from) > new Date(to)) {
      return errorResponse(res, {
        statusCode: 400,
        code: 'INVALID_DATE_RANGE',
        message: '"from" date cannot be after "to" date.'
      });
    }
  }

  next();
};

/**
 * Validate pagination parameters
 */
const validatePagination = (req, res, next) => {
  const { page, limit } = req.query;

  if (page !== undefined) {
    const parsedPage = parseInt(page, 10);
    if (isNaN(parsedPage) || parsedPage < 1) {
      return errorResponse(res, {
        statusCode: 400,
        code: 'INVALID_PAGINATION',
        message: 'Query parameter "page" must be a positive integer >= 1.'
      });
    }
  }

  if (limit !== undefined) {
    const parsedLimit = parseInt(limit, 10);
    if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
      return errorResponse(res, {
        statusCode: 400,
        code: 'INVALID_PAGINATION',
        message: 'Query parameter "limit" must be an integer between 1 and 100.'
      });
    }
  }

  next();
};

module.exports = {
  validateDateRange,
  validatePagination
};
