const authService = require('./auth.service');
const { successResponse } = require('../../utils/apiResponse');

/**
 * @desc    Register a new user
 * @route   POST /api/v1/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { user, token } = await authService.registerUser(req.body);

    return successResponse(res, {
      statusCode: 201,
      message: 'Account registered successfully',
      data: {
        user,
        token
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate user & retrieve JWT token
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { user, token } = await authService.loginUser(req.body);

    return successResponse(res, {
      statusCode: 200,
      message: 'Login successful',
      data: {
        user,
        token
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get currently authenticated user's profile
 * @route   GET /api/v1/auth/me
 * @access  Private (Authenticated)
 */
const getMe = async (req, res, next) => {
  try {
    return successResponse(res, {
      statusCode: 200,
      message: 'Profile retrieved successfully',
      data: {
        user: req.user
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update current user's profile
 * @route   PUT /api/v1/auth/profile
 * @access  Private (Authenticated)
 */
const updateProfile = async (req, res, next) => {
  try {
    const updatedUser = await authService.updateUserProfile(req.user._id, req.body);

    return successResponse(res, {
      statusCode: 200,
      message: 'Profile updated successfully',
      data: {
        user: updatedUser
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    RBAC Verification test endpoint
 * @route   GET /api/v1/auth/admin-check
 * @access  Private (Admin only)
 */
const adminCheck = async (req, res, next) => {
  try {
    return successResponse(res, {
      statusCode: 200,
      message: 'Admin authorization verified successfully',
      data: {
        adminId: req.user._id,
        role: req.user.role,
        verifiedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  adminCheck
};
