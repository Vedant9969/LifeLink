const jwt = require('jsonwebtoken');
const User = require('./user.model');
const logger = require('../../config/logger');

/**
 * Retrieve secure JWT secret with production verification
 */
const getJwtSecret = () => {
  if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
    throw new Error('FATAL SECURITY ERROR: JWT_SECRET environment variable must be set in production mode.');
  }
  return process.env.JWT_SECRET || 'lifelink_cloud_computing_super_secret_jwt_key_2024';
};

/**
 * Generate signed JWT token
 */
const generateToken = (user) => {
  const secret = getJwtSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
      name: user.name
    },
    secret,
    { expiresIn }
  );
};

/**
 * Register a new user
 */
const registerUser = async (userData) => {
  const normalizedEmail = userData.email.toLowerCase().trim();

  // Check duplicate email
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    const error = new Error('An account with this email address already exists');
    error.statusCode = 409;
    error.code = 'EMAIL_ALREADY_EXISTS';
    throw error;
  }

  // Create user
  const user = new User({
    name: userData.name.trim(),
    email: normalizedEmail,
    password: userData.password,
    phone: userData.phone ? userData.phone.trim() : '',
    role: userData.role || 'victim',
    organization: userData.organization ? userData.organization.trim() : '',
    location: userData.location || { type: 'Point', coordinates: [0, 0] }
  });

  await user.save();
  logger.info(`New user registered successfully: [${user.role.toUpperCase()}] ${user.email} (ID: ${user._id})`);

  const token = generateToken(user);
  return { user, token };
};

/**
 * Authenticate existing user
 */
const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();

  // Find user and explicitly include password for verification
  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    logger.warn(`Failed login attempt for nonexistent email: ${normalizedEmail}`);
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    error.code = 'INVALID_CREDENTIALS';
    throw error;
  }

  if (!user.isActive) {
    const error = new Error('Your account has been deactivated. Please contact an administrator');
    error.statusCode = 403;
    error.code = 'ACCOUNT_DEACTIVATED';
    throw error;
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    logger.warn(`Failed login attempt (bad password) for email: ${normalizedEmail}`);
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    error.code = 'INVALID_CREDENTIALS';
    throw error;
  }

  // Update last login timestamp
  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  logger.info(`User logged in: [${user.role.toUpperCase()}] ${user.email} (ID: ${user._id})`);

  const token = generateToken(user);
  return { user, token };
};

/**
 * Get current user profile
 */
const getUserProfile = async (userId) => {
  const user = await User.findById(userId).select('-password');
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    error.code = 'USER_NOT_FOUND';
    throw error;
  }
  return user;
};

/**
 * Update user profile (prevents role elevation or password mutation)
 */
const updateUserProfile = async (userId, updateData) => {
  const user = await User.findById(userId);
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    error.code = 'USER_NOT_FOUND';
    throw error;
  }

  // Safe whitelist of updatable fields
  if (updateData.name !== undefined) user.name = updateData.name.trim();
  if (updateData.phone !== undefined) user.phone = updateData.phone.trim();
  if (updateData.organization !== undefined) user.organization = updateData.organization.trim();
  if (updateData.location !== undefined) {
    user.location = {
      type: 'Point',
      coordinates: updateData.location.coordinates || user.location.coordinates,
      address: updateData.location.address !== undefined ? updateData.location.address : user.location.address
    };
  }

  await user.save();
  logger.info(`User profile updated for ID: ${user._id}`);
  return user;
};

module.exports = {
  generateToken,
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile
};
