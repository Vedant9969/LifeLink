const resourceService = require('./resource.service');
const { successResponse } = require('../../utils/apiResponse');

/**
 * @desc    Register a new inventory resource
 * @route   POST /api/v1/resources
 * @access  Private (Admin, NGO, Hospital)
 */
const createResource = async (req, res, next) => {
  try {
    const resource = await resourceService.createResource(req.user, req.body);

    return successResponse(res, {
      statusCode: 201,
      message: 'Resource registered in inventory successfully',
      data: { resource }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    List all inventory resources with filters & pagination
 * @route   GET /api/v1/resources
 * @access  Private
 */
const getResources = async (req, res, next) => {
  try {
    const result = await resourceService.getResources(req.query, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Resources retrieved successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Find resources near coordinates
 * @route   GET /api/v1/resources/nearby
 * @access  Private
 */
const getNearbyResources = async (req, res, next) => {
  try {
    const result = await resourceService.getNearbyResources(req.query, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Nearby resources retrieved successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get resource details by ID
 * @route   GET /api/v1/resources/:id
 * @access  Private
 */
const getResourceById = async (req, res, next) => {
  try {
    const resource = await resourceService.getResourceById(req.params.id, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Resource details retrieved successfully',
      data: { resource }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update resource metadata
 * @route   PUT /api/v1/resources/:id
 * @access  Private (Admin, Resource Creator)
 */
const updateResource = async (req, res, next) => {
  try {
    const resource = await resourceService.updateResource(req.params.id, req.user, req.body);

    return successResponse(res, {
      statusCode: 200,
      message: 'Resource updated successfully',
      data: { resource }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Execute atomic stock operations (add, reserve, release, distribute, adjust)
 * @route   PATCH /api/v1/resources/:id/stock
 * @access  Private (Admin, NGO, Hospital)
 */
const updateStock = async (req, res, next) => {
  try {
    const resource = await resourceService.updateStock(req.params.id, req.user, req.body);

    return successResponse(res, {
      statusCode: 200,
      message: 'Stock updated successfully',
      data: { resource }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Allocate resource items to a relief request
 * @route   POST /api/v1/resources/allocate
 * @access  Private (Admin, NGO, Hospital)
 */
const allocateResource = async (req, res, next) => {
  try {
    const allocation = await resourceService.allocateResource(req.user, req.body);

    return successResponse(res, {
      statusCode: 201,
      message: 'Resource allocated to relief request successfully',
      data: { allocation }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update allocation lifecycle status (reserved -> dispatched -> delivered / cancelled)
 * @route   PATCH /api/v1/resources/allocations/:id/status
 * @access  Private (Admin, NGO, Hospital, Assigned Volunteer)
 */
const updateAllocationStatus = async (req, res, next) => {
  try {
    const allocation = await resourceService.updateAllocationStatus(req.params.id, req.user, req.body);

    return successResponse(res, {
      statusCode: 200,
      message: 'Allocation status updated successfully',
      data: { allocation }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all resource allocations for a relief request
 * @route   GET /api/v1/resources/allocations/request/:requestId
 * @access  Private
 */
const getAllocationsByRequest = async (req, res, next) => {
  try {
    const allocations = await resourceService.getAllocationsByRequest(req.params.requestId, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Allocations retrieved successfully',
      data: { allocations }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Soft delete / deactivate a resource
 * @route   DELETE /api/v1/resources/:id
 * @access  Private (Admin, Resource Creator)
 */
const deleteResource = async (req, res, next) => {
  try {
    const result = await resourceService.deleteResource(req.params.id, req.user);

    return successResponse(res, {
      statusCode: 200,
      message: 'Resource deactivated successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createResource,
  getResources,
  getNearbyResources,
  getResourceById,
  updateResource,
  updateStock,
  allocateResource,
  updateAllocationStatus,
  getAllocationsByRequest,
  deleteResource
};
