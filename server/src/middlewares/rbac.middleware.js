const { errorResponse } = require('../utils/apiResponse');
const logger = require('../config/logger');

/**
 * Role-Based Access Control (RBAC) Middleware
 * Restricts endpoint access to specific authorized user roles.
 *
 * @param  {...string} allowedRoles - List of permitted roles
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, {
        statusCode: 401,
        code: 'UNAUTHENTICATED',
        message: 'Authentication required prior to role authorization.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      logger.warn(`Access forbidden for user ${req.user._id} (role: ${req.user.role}) on restricted route: ${req.method} ${req.originalUrl}`);

      return errorResponse(res, {
        statusCode: 403,
        code: 'FORBIDDEN_ROLE',
        message: `Forbidden: Role '${req.user.role}' is not authorized to access this resource. Allowed roles: [${allowedRoles.join(', ')}]`
      });
    }

    next();
  };
};

module.exports = {
  authorizeRoles
};
