const mongoose = require('mongoose');
const { RELIEF_PRIORITY, RELIEF_REQUEST_STATUS, ASSISTANCE_TYPE } = require('../../constants');

const requestedItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Resource item name is required'],
      trim: true
    },
    category: {
      type: String,
      required: [true, 'Resource category is required'],
      enum: {
        values: Object.values(ASSISTANCE_TYPE),
        message: 'Invalid assistance category for requested resource'
      }
    },
    quantity: {
      type: Number,
      required: [true, 'Resource quantity is required'],
      min: [1, 'Quantity must be at least 1']
    },
    unit: {
      type: String,
      required: [true, 'Unit of measurement is required (e.g. packets, litres, boxes, units)'],
      trim: true
    },
    notes: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { _id: true }
);

const reliefStatusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: Object.values(RELIEF_REQUEST_STATUS),
      required: true
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    changedAt: {
      type: Date,
      default: Date.now
    },
    notes: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { _id: false }
);

const reliefRequestSchema = new mongoose.Schema(
  {
    emergencyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Emergency',
      required: [true, 'Associated emergency incident reference is required']
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Requesting user/organization reference is required']
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    title: {
      type: String,
      required: [true, 'Relief request title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters long'],
      maxlength: [150, 'Title cannot exceed 150 characters']
    },
    description: {
      type: String,
      required: [true, 'Relief request description is required'],
      trim: true
    },
    assistanceType: {
      type: String,
      required: [true, 'Primary assistance type is required'],
      enum: {
        values: Object.values(ASSISTANCE_TYPE),
        message: 'Invalid assistance type'
      }
    },
    priority: {
      type: String,
      required: [true, 'Priority level is required'],
      enum: {
        values: Object.values(RELIEF_PRIORITY),
        message: 'Invalid priority level'
      },
      default: RELIEF_PRIORITY.P2_HIGH
    },
    status: {
      type: String,
      required: [true, 'Status is required'],
      enum: {
        values: Object.values(RELIEF_REQUEST_STATUS),
        message: 'Invalid relief request status'
      },
      default: RELIEF_REQUEST_STATUS.PENDING
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Coordinates [longitude, latitude] are required'],
        validate: {
          validator: function (coords) {
            return (
              Array.isArray(coords) &&
              coords.length === 2 &&
              typeof coords[0] === 'number' &&
              typeof coords[1] === 'number' &&
              coords[0] >= -180 &&
              coords[0] <= 180 &&
              coords[1] >= -90 &&
              coords[1] <= 90
            );
          },
          message: 'Invalid GeoJSON coordinates. Longitude between -180 and 180, Latitude between -90 and 90.'
        }
      },
      address: {
        type: String,
        trim: true,
        default: ''
      }
    },
    requestedItems: {
      type: [requestedItemSchema],
      default: []
    },
    notes: {
      type: String,
      trim: true,
      default: ''
    },
    fulfilledAt: {
      type: Date,
      default: null
    },
    closedAt: {
      type: Date,
      default: null
    },
    statusHistory: [reliefStatusHistorySchema],
    isDeleted: {
      type: Boolean,
      default: false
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
reliefRequestSchema.index({ location: '2dsphere' });
reliefRequestSchema.index({ emergencyId: 1 });
reliefRequestSchema.index({ requestedBy: 1 });
reliefRequestSchema.index({ assignedTo: 1 });
reliefRequestSchema.index({ status: 1, priority: 1, assistanceType: 1 });
reliefRequestSchema.index({ createdAt: -1 });

const ReliefRequest = mongoose.model('ReliefRequest', reliefRequestSchema);

module.exports = ReliefRequest;
