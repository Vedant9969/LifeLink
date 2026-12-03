const volunteerService = require('./volunteer.service');
const { successResponse } = require('../../utils/apiResponse');

/**
 * @desc    Get logged-in volunteer's own profile
 * @route   GET /api/v1/volunteers/me
 * @access  Private (Volunteer role)
 */
const getOwnProfile = async (req, res, next) => {
  try {
    const profile = await volunteerService.getOwnProfile(req.user._id);

    return successResponse(res, {
      statusCode: 200,
      message: 'Volunteer profile retrieved successfully',
      data: { profile }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create/initialize own volunteer profile
 * @route   POST /api/v1/volunteers/profile
 * @access  Private (Volunteer role)
 */
const createOwnProfile = async (req, res, next) => {
  try {
    const profile = await volunteerService.createOwnProfile(req.user, req.body);

    return successResponse(res, {
      statusCode: 201,
      message: 'Volunteer profile initialized successfully',
      data: { profile }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update logged-in volunteer's own profile
 * @route   PUT /api/v1/volunteers/me
 * @access  Private (Volunteer role)
 */
const updateOwnProfile = async (req, res, next) => {
  try {
    const profile = await volunteerService.updateOwnProfile(req.user, req.body);

    return successResponse(res, {
      statusCode: 200,
      message: 'Volunteer profile updated successfully',
      data: { profile }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Quick toggle availability status
 * @route   PATCH /api/v1/volunteers/availability
 * @access  Private (Volunteer role)
 */
const updateAvailability = async (req, res, next) => {
  try {
    const profile = await volunteerService.updateAvailability(req.user, req.body);

    return successResponse(res, {
      statusCode: 200,
      message: `Availability updated to '${profile.availabilityStatus}'`,
      data: { 
        isAvailable: profile.isAvailable, 
        availabilityStatus: profile.availabilityStatus 
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single volunteer profile by ID
 * @route   GET /api/v1/volunteers/:id
 * @access  Private (RBAC scoped)
 */
const getById = async (req, res, next) => {
  try {
    const profile = await volunteerService.getVolunteerById(req.params.id, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Volunteer profile details retrieved successfully',
      data: { profile }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get list of volunteers with search & filters
 * @route   GET /api/v1/volunteers
 * @access  Private (Admin, NGO, Hospital)
 */
const getAll = async (req, res, next) => {
  try {
    const { volunteers, meta } = await volunteerService.getVolunteers(req.query, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Volunteers retrieved successfully',
      data: { volunteers },
      meta
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Find volunteers near coordinates
 * @route   GET /api/v1/volunteers/nearby
 * @access  Private (Admin, NGO, Hospital)
 */
const getNearby = async (req, res, next) => {
  try {
    const result = await volunteerService.getNearbyVolunteers(req.query, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Nearby volunteers retrieved successfully',
      data: result.volunteers,
      meta: result.meta
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Match available volunteers for a specific relief request
 * @route   GET /api/v1/volunteers/match/:reliefRequestId
 * @access  Private (Admin, NGO, Hospital)
 */
const matchForRelief = async (req, res, next) => {
  try {
    const result = await volunteerService.matchVolunteersForRelief(req.params.reliefRequestId, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Volunteer matches calculated successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOwnProfile,
  createOwnProfile,
  updateOwnProfile,
  updateAvailability,
  getById,
  getAll,
  getNearby,
  matchForRelief
};
