const mongoose = require('mongoose');
const { RESOURCE_ALLOCATION_STATUS } = require('../../constants');

const resourceAllocationSchema = new mongoose.Schema(
  {
    resource: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      required: [true, 'Resource reference is required']
    },
    reliefRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReliefRequest',
      required: [true, 'Associated ReliefRequest reference is required']
    },
    quantity: {
      type: Number,
      required: [true, 'Allocated quantity is required'],
      min: [1, 'Allocated quantity must be at least 1']
    },
    allocatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User who created this allocation is required']
    },
    reliefCenter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReliefCenter',
      default: null
    },
    assignedVolunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    status: {
      type: String,
      enum: {
        values: Object.values(RESOURCE_ALLOCATION_STATUS),
        message: 'Invalid allocation status'
      },
      default: RESOURCE_ALLOCATION_STATUS.RESERVED
    },
    notes: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        return ret;
      }
    },
    toObject: {
      transform: (doc, ret) => {
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Indexes
resourceAllocationSchema.index({ reliefRequest: 1 });
resourceAllocationSchema.index({ resource: 1 });
resourceAllocationSchema.index({ assignedVolunteer: 1 });
resourceAllocationSchema.index({ status: 1 });

const ResourceAllocation = mongoose.model('ResourceAllocation', resourceAllocationSchema);

module.exports = ResourceAllocation;
