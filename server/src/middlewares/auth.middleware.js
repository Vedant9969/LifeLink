
const jwt = require('jsonwebtoken');
const User = require('../modules/auth/user.model');
const { errorResponse } = require('../utils/apiResponse');
const logger = require('../config/logger');

const authenticate = async (req, res, next) => {
  try {
    let token = null;

    // Check Authorization header (Format: Bearer <token>)
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    if (!token) {
      return errorResponse(res, {
        statusCode: 401,
        code: 'AUTH_TOKEN_MISSING',
        message: 'Access denied. No authorization token provided.'
      });
    }

    // JWT secret must always come from environment variables
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error(
        'FATAL SECURITY ERROR: JWT_SECRET environment variable must be configured.'
      );
    }

    // Verify token
    const decoded = jwt.verify(token, secret);

    // Fetch user from database
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return errorResponse(res, {
        statusCode: 401,
        code: 'AUTH_USER_NOT_FOUND',
        message: 'The user belonging to this token no longer exists.'
      });
    }

    if (!user.isActive) {
      return errorResponse(res, {
        statusCode: 403,
        code: 'ACCOUNT_DEACTIVATED',
        message: 'This user account has been deactivated. Please contact an administrator.'
      });
    }

    req.user = user;
    next();

  } catch (error) {
    logger.debug(`Authentication failed: ${error.message}`);

    if (error.name === 'JsonWebTokenError') {
      return errorResponse(res, {
        statusCode: 401,
        code: 'AUTH_TOKEN_INVALID',
        message: 'Invalid authorization token.'
      });
    }

    if (error.name === 'TokenExpiredError') {
      return errorResponse(res, {
        statusCode: 401,
        code: 'AUTH_TOKEN_EXPIRED',
        message: 'Authorization token has expired. Please sign in again.'
      });
    }

    return errorResponse(res, {
      statusCode: 500,
      code: 'AUTH_INTERNAL_ERROR',
      message: 'Authentication processing failed.'
    });
  }
};

module.exports = {
  authenticate
};
