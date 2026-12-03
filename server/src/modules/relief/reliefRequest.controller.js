const reliefRequestService = require('./reliefRequest.service');
const { successResponse } = require('../../utils/apiResponse');

/**
 * @desc    Create a new relief request from a verified emergency
 * @route   POST /api/v1/relief-requests
 * @access  Private (Admin, NGO, Hospital)
 */
const create = async (req, res, next) => {
  try {
    const reliefRequest = await reliefRequestService.createReliefRequest(req.user, req.body);

    return successResponse(res, {
      statusCode: 201,
      message: 'Relief request created successfully. Dispatch workflow initiated.',
      data: { reliefRequest }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all relief requests with filters
 * @route   GET /api/v1/relief-requests
 * @access  Private (Authenticated users)
 */
const getAll = async (req, res, next) => {
  try {
    const { reliefRequests, meta } = await reliefRequestService.getReliefRequests(req.query, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Relief requests retrieved successfully',
      data: { reliefRequests },
      meta
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current user's relevant relief requests
 * @route   GET /api/v1/relief-requests/my
 * @access  Private (Authenticated users)
 */
const getMy = async (req, res, next) => {
  try {
    const { reliefRequests, meta } = await reliefRequestService.getMyReliefRequests(req.user, req.query);

    return successResponse(res, {
      statusCode: 200,
      message: 'My relief requests retrieved successfully',
      data: { reliefRequests },
      meta
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single relief request by ID
 * @route   GET /api/v1/relief-requests/:id
 * @access  Private (Authenticated users)
 */
const getById = async (req, res, next) => {
  try {
    const reliefRequest = await reliefRequestService.getReliefRequestById(req.params.id, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Relief request details retrieved successfully',
      data: { reliefRequest }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update relief request details
 * @route   PUT /api/v1/relief-requests/:id
 * @access  Private (Creator organization or Admin)
 */
const update = async (req, res, next) => {
  try {
    const reliefRequest = await reliefRequestService.updateReliefRequest(req.params.id, req.user, req.body);

    return successResponse(res, {
      statusCode: 200,
      message: 'Relief request updated successfully',
      data: { reliefRequest }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Transition relief request status
 * @route   PATCH /api/v1/relief-requests/:id/status
 * @access  Private (Authorized roles: Admin, NGO, Hospital, Volunteer)
 */
const updateStatus = async (req, res, next) => {
  try {
    const reliefRequest = await reliefRequestService.updateReliefRequestStatus(req.params.id, req.user, req.body);

    return successResponse(res, {
      statusCode: 200,
      message: `Relief request status updated to '${reliefRequest.status}'`,
      data: { reliefRequest }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel / soft-delete relief request
 * @route   DELETE /api/v1/relief-requests/:id
 * @access  Private (Creator organization or Admin)
 */
const deleteRecord = async (req, res, next) => {
  try {
    const result = await reliefRequestService.deleteReliefRequest(req.params.id, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Relief request cancelled and marked inactive',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign a volunteer to a relief request
 * @route   PATCH /api/v1/relief-requests/:id/assign
 * @access  Private (Admin, NGO, Hospital)
 */
const assignVolunteer = async (req, res, next) => {
  try {
    const { volunteerUserId, notes } = req.body;
    if (!volunteerUserId) {
      const error = new Error('volunteerUserId is required to assign volunteer');
      error.statusCode = 400;
      throw error;
    }

    const reliefRequest = await reliefRequestService.assignVolunteer(
      req.params.id,
      volunteerUserId,
      req.user,
      notes
    );

    return successResponse(res, {
      statusCode: 200,
      message: 'Volunteer successfully assigned to relief request',
      data: { reliefRequest }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Unassign / release a volunteer from a relief request
 * @route   PATCH /api/v1/relief-requests/:id/unassign
 * @access  Private (Assigned Volunteer, Coordinator, Admin)
 */
const unassignVolunteer = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const reliefRequest = await reliefRequestService.unassignVolunteer(
      req.params.id,
      req.user,
      reason
    );

    return successResponse(res, {
      statusCode: 200,
      message: 'Volunteer successfully released from relief request',
      data: { reliefRequest }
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
  deleteRecord,
  assignVolunteer,
  unassignVolunteer
};
