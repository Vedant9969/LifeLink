const reliefCenterService = require('./reliefCenter.service');
const { successResponse } = require('../../utils/apiResponse');

/**
 * @desc    Create a new relief center
 * @route   POST /api/v1/relief-centers
 * @access  Private (Admin, NGO)
 */
const createReliefCenter = async (req, res, next) => {
  try {
    const center = await reliefCenterService.createReliefCenter(req.user, req.body);

    return successResponse(res, {
      statusCode: 201,
      message: 'Relief center created successfully',
      data: { center }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all relief centers with filtering & pagination
 * @route   GET /api/v1/relief-centers
 * @access  Private
 */
const getReliefCenters = async (req, res, next) => {
  try {
    const result = await reliefCenterService.getReliefCenters(req.query, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Relief centers retrieved successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Find relief centers near coordinates
 * @route   GET /api/v1/relief-centers/nearby
 * @access  Private
 */
const getNearbyReliefCenters = async (req, res, next) => {
  try {
    const result = await reliefCenterService.getNearbyReliefCenters(req.query, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Nearby relief centers retrieved successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get relief center details by ID
 * @route   GET /api/v1/relief-centers/:id
 * @access  Private
 */
const getReliefCenterById = async (req, res, next) => {
  try {
    const center = await reliefCenterService.getReliefCenterById(req.params.id, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Relief center details retrieved successfully',
      data: { center }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update relief center details
 * @route   PUT /api/v1/relief-centers/:id
 * @access  Private (Admin, Center Manager)
 */
const updateReliefCenter = async (req, res, next) => {
  try {
    const center = await reliefCenterService.updateReliefCenter(req.params.id, req.user, req.body);

    return successResponse(res, {
      statusCode: 200,
      message: 'Relief center updated successfully',
      data: { center }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update relief center occupancy / capacity
 * @route   PATCH /api/v1/relief-centers/:id/capacity
 * @access  Private (Admin, NGO, Hospital, Center Manager)
 */
const updateCapacity = async (req, res, next) => {
  try {
    const center = await reliefCenterService.updateCapacity(req.params.id, req.user, req.body);

    return successResponse(res, {
      statusCode: 200,
      message: 'Relief center capacity updated successfully',
      data: { center }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Soft delete / deactivate a relief center
 * @route   DELETE /api/v1/relief-centers/:id
 * @access  Private (Admin, Center Manager)
 */
const deleteReliefCenter = async (req, res, next) => {
  try {
    const result = await reliefCenterService.deleteReliefCenter(req.params.id, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Relief center deactivated successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReliefCenter,
  getReliefCenters,
  getNearbyReliefCenters,
  getReliefCenterById,
  updateReliefCenter,
  updateCapacity,
  deleteReliefCenter
};
