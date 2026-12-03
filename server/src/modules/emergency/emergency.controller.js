const emergencyService = require('./emergency.service');
const { successResponse } = require('../../utils/apiResponse');

/**
 * @desc    Report a new emergency incident
 * @route   POST /api/v1/emergencies
 * @access  Private (Authenticated users, victims, etc.)
 */
const create = async (req, res, next) => {
  try {
    const emergency = await emergencyService.createEmergency(req.user, req.body);

    return successResponse(res, {
      statusCode: 201,
      message: 'Emergency reported successfully. Relief services notified.',
      data: { emergency }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all emergencies with filters
 * @route   GET /api/v1/emergencies
 * @access  Private (All authenticated roles)
 */
const getAll = async (req, res, next) => {
  try {
    const { emergencies, meta } = await emergencyService.getEmergencies(req.query, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Emergencies retrieved successfully',
      data: { emergencies },
      meta
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current user's reported emergencies
 * @route   GET /api/v1/emergencies/my
 * @access  Private (Authenticated users)
 */
const getMy = async (req, res, next) => {
  try {
    const { emergencies, meta } = await emergencyService.getMyEmergencies(req.user._id, req.query);

    return successResponse(res, {
      statusCode: 200,
      message: 'My reported emergencies retrieved successfully',
      data: { emergencies },
      meta
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get emergency details by ID
 * @route   GET /api/v1/emergencies/:id
 * @access  Private (Authenticated users)
 */
const getById = async (req, res, next) => {
  try {
    const emergency = await emergencyService.getEmergencyById(req.params.id);

    return successResponse(res, {
      statusCode: 200,
      message: 'Emergency details retrieved successfully',
      data: { emergency }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update emergency details
 * @route   PUT /api/v1/emergencies/:id
 * @access  Private (Owner victim or Admin)
 */
const update = async (req, res, next) => {
  try {
    const emergency = await emergencyService.updateEmergency(req.params.id, req.user, req.body);

    return successResponse(res, {
      statusCode: 200,
      message: 'Emergency report updated successfully',
      data: { emergency }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Transition emergency status / triage
 * @route   PATCH /api/v1/emergencies/:id/status
 * @access  Private (Admin, NGO, Hospital, or Owner victim cancellation)
 */
const updateStatus = async (req, res, next) => {
  try {
    const emergency = await emergencyService.updateEmergencyStatus(req.params.id, req.user, req.body);

    return successResponse(res, {
      statusCode: 200,
      message: `Emergency status updated to '${emergency.status}'`,
      data: { emergency }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete / Cancel emergency report
 * @route   DELETE /api/v1/emergencies/:id
 * @access  Private (Owner victim or Admin)
 */
const deleteRecord = async (req, res, next) => {
  try {
    const result = await emergencyService.deleteEmergency(req.params.id, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Emergency report cancelled and marked inactive',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  create,
  getAll,
  getMy,
  getById,
  update,
  updateStatus,
  deleteRecord
};
