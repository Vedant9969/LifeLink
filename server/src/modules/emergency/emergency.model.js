const mongoose = require('mongoose');
const { EMERGENCY_SEVERITY, EMERGENCY_STATUS, EMERGENCY_TYPE, RELIEF_PRIORITY } = require('../../constants');

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: Object.values(EMERGENCY_STATUS),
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

const emergencySchema = new mongoose.Schema(
  {
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporting user is required']
    },
    title: {
      type: String,
      required: [true, 'Emergency title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters long'],
      maxlength: [150, 'Title cannot exceed 150 characters']
    },
    description: {
      type: String,
      required: [true, 'Emergency description is required'],
      trim: true
    },
    emergencyType: {
      type: String,
      required: [true, 'Emergency type is required'],
      enum: {
        values: Object.values(EMERGENCY_TYPE),
        message: 'Invalid emergency type'
      }
    },
    severity: {
      type: String,
      required: [true, 'Severity level is required'],
      enum: {
        values: Object.values(EMERGENCY_SEVERITY),
        message: 'Invalid severity level'
      },
      default: EMERGENCY_SEVERITY.MEDIUM
    },
    status: {
      type: String,
      required: [true, 'Status is required'],
      enum: {
        values: Object.values(EMERGENCY_STATUS),
        message: 'Invalid status value'
      },
      default: EMERGENCY_STATUS.REPORTED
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
          message: 'Invalid GeoJSON coordinates. Longitude must be between -180 and 180, Latitude between -90 and 90.'
        }
      }
    },
    address: {
      type: String,
      trim: true,
      default: ''
    },
    contactPhone: {
      type: String,
      trim: true,
      default: ''
    },
    peopleAffected: {
      type: Number,
      default: 1,
      min: [1, 'Number of people affected must be at least 1']
    },
    imageUrl: {
      type: String,
      trim: true,
      default: ''
    },
    triageInfo: {
      verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
      },
      verifiedAt: {
        type: Date,
        default: null
      },
      notes: {
        type: String,
        trim: true,
        default: ''
      },
      priority: {
        type: String,
        enum: [...Object.values(RELIEF_PRIORITY), null],
        default: null
      }
    },
    statusHistory: [statusHistorySchema],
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

// Geospatial 2dsphere index for radius / proximity queries
emergencySchema.index({ location: '2dsphere' });

// Compound indexes for fast status, severity, and type filtering
emergencySchema.index({ status: 1, severity: 1, emergencyType: 1 });
emergencySchema.index({ reportedBy: 1, isDeleted: 1 });
emergencySchema.index({ createdAt: -1 });

const Emergency = mongoose.model('Emergency', emergencySchema);

module.exports = Emergency;
