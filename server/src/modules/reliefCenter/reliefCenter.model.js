const mongoose = require('mongoose');
const { RELIEF_CENTER_TYPE, RELIEF_CENTER_STATUS } = require('../../constants');

const reliefCenterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Relief center name is required'],
      trim: true,
      minlength: [3, 'Name must be at least 3 characters'],
      maxlength: [150, 'Name cannot exceed 150 characters']
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    centerType: {
      type: String,
      required: [true, 'Center type is required'],
      enum: {
        values: Object.values(RELIEF_CENTER_TYPE),
        message: 'Invalid relief center type'
      },
      default: RELIEF_CENTER_TYPE.DISTRIBUTION
    },
    address: {
      type: String,
      required: [true, 'Physical address is required'],
      trim: true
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
          message: 'Invalid GeoJSON coordinates. Longitude must be -180 to 180, Latitude -90 to 90.'
        }
      }
    },
    contactPhone: {
      type: String,
      trim: true,
      default: ''
    },
    contactEmail: {
      type: String,
      trim: true,
      default: ''
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [0, 'Capacity cannot be negative']
    },
    currentOccupancy: {
      type: Number,
      default: 0,
      min: [0, 'Current occupancy cannot be negative'],
      validate: {
        validator: function (val) {
          return val <= this.capacity;
        },
        message: 'Current occupancy cannot exceed maximum capacity'
      }
    },
    availableCapacity: {
      type: Number,
      default: 0,
      min: [0, 'Available capacity cannot be negative']
    },
    status: {
      type: String,
      enum: {
        values: Object.values(RELIEF_CENTER_STATUS),
        message: 'Invalid center status'
      },
      default: RELIEF_CENTER_STATUS.ACTIVE
    },
    operatingHours: {
      type: String,
      trim: true,
      default: '24/7'
    },
    facilities: {
      type: [String],
      default: []
    },
    managedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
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

// Pre-save hook: auto-compute availableCapacity and update full status if needed
reliefCenterSchema.pre('save', function (next) {
  if (this.capacity !== undefined && this.currentOccupancy !== undefined) {
    this.availableCapacity = Math.max(0, this.capacity - this.currentOccupancy);
    if (this.currentOccupancy >= this.capacity && this.capacity > 0 && this.status === RELIEF_CENTER_STATUS.ACTIVE) {
      this.status = RELIEF_CENTER_STATUS.FULL;
    } else if (this.currentOccupancy < this.capacity && this.status === RELIEF_CENTER_STATUS.FULL) {
      this.status = RELIEF_CENTER_STATUS.ACTIVE;
    }
  }
  next();
});

// Indexes
reliefCenterSchema.index({ location: '2dsphere' });
reliefCenterSchema.index({ status: 1, centerType: 1 });
reliefCenterSchema.index({ managedBy: 1 });

const ReliefCenter = mongoose.model('ReliefCenter', reliefCenterSchema);

module.exports = ReliefCenter;
