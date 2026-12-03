const { ROLES } = require('../../constants');
const { errorResponse } = require('../../utils/apiResponse');

const validateRegistration = (req, res, next) => {
  const { name, email, password, role, phone, organization } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push({ field: 'name', message: 'Name is required and must be at least 2 characters long' });
  }

  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
  if (!email || !emailRegex.test(email.trim())) {
    errors.push({ field: 'email', message: 'A valid email address is required' });
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push({ field: 'password', message: 'Password is required and must be at least 6 characters long' });
  }

  if (role && !Object.values(ROLES).includes(role)) {
    errors.push({
      field: 'role',
      message: `Role must be one of: ${Object.values(ROLES).join(', ')}`
    });
  }

  // Security Hardening (M9): Disallow unauthorized public registration for administrator role
  if (role === ROLES.ADMIN) {
    const adminKey = req.headers['x-admin-key'] || req.body?.adminKey;
    const expectedKey = process.env.ADMIN_PROVISION_KEY || 'lifelink-secure-admin-key-2024';

    if (!adminKey || adminKey !== expectedKey) {
      return errorResponse(res, {
        statusCode: 403,
        code: 'FORBIDDEN_ROLE',
        message: 'Public registration for administrator accounts is prohibited. Administrator accounts must be securely provisioned with an authorized provisioning key.'
      });
    }
  }

  if ((role === ROLES.NGO || role === ROLES.HOSPITAL) && (!organization || organization.trim().length < 2)) {
    errors.push({
      field: 'organization',
      message: 'Organization name is required for NGO and Hospital registrations'
    });
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Registration validation failed',
      details: errors
    });
  }

  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
  if (!email || !emailRegex.test(email.trim())) {
    errors.push({ field: 'email', message: 'A valid email address is required' });
  }

  if (!password || typeof password !== 'string' || password.trim().length === 0) {
    errors.push({ field: 'password', message: 'Password is required' });
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Login validation failed',
      details: errors
    });
  }

  next();
};

const validateProfileUpdate = (req, res, next) => {
  const { name, phone, organization, location } = req.body;
  const errors = [];

  if (name !== undefined && (typeof name !== 'string' || name.trim().length < 2)) {
    errors.push({ field: 'name', message: 'Name must be at least 2 characters long' });
  }

  if (location) {
    if (location.coordinates && (!Array.isArray(location.coordinates) || location.coordinates.length !== 2)) {
      errors.push({ field: 'location.coordinates', message: 'Location coordinates must be an array of [longitude, latitude]' });
    }
  }

  if (errors.length > 0) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Profile update validation failed',
      details: errors
    });
  }

  next();
};

module.exports = {
  validateRegistration,
  validateLogin,
  validateProfileUpdate
};
