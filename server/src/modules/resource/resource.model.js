const mongoose = require('mongoose');
const { 
  RESOURCE_CATEGORY, 
  RESOURCE_CONDITION, 
  INVENTORY_OPERATION 
} = require('../../constants');

const inventoryTransactionSchema = new mongoose.Schema(
  {
    operation: {
      type: String,
      required: true,
      enum: {
        values: Object.values(INVENTORY_OPERATION),
        message: 'Invalid inventory transaction operation'
      }
    },
    quantity: {
      type: Number,
      required: true
    },
    previousQuantity: {
      type: Number,
      required: true
    },
    newQuantity: {
      type: Number,
      required: true
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    relatedReliefRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReliefRequest',
      default: null
    },
    relatedReliefCenter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReliefCenter',
      default: null
    },
    notes: {
      type: String,
      trim: true,
      default: ''
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const resourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Resource name is required'],
      trim: true,
      minlength: [2, 'Resource name must be at least 2 characters long'],
      maxlength: [120, 'Resource name cannot exceed 120 characters']
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    category: {
      type: String,
      required: [true, 'Resource category is required'],
      enum: {
        values: Object.values(RESOURCE_CATEGORY),
        message: 'Invalid resource category'
      }
    },
    quantity: {
      type: Number,
      required: [true, 'Total stock quantity is required'],
      min: [0, 'Total quantity cannot be negative']
    },
    availableQuantity: {
      type: Number,
      min: [0, 'Available quantity cannot be negative']
    },
    reservedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Reserved quantity cannot be negative']
    },
    unit: {
      type: String,
      required: [true, 'Unit of measurement is required (e.g. boxes, litres, kits, units)'],
      trim: true
    },
    minimumStockLevel: {
      type: Number,
      default: 10,
      min: [0, 'Minimum stock level cannot be negative']
    },
    condition: {
      type: String,
      enum: {
        values: Object.values(RESOURCE_CONDITION),
        message: 'Invalid resource condition'
      },
      default: RESOURCE_CONDITION.NEW
    },
    source: {
      type: String,
      trim: true,
      default: 'Relief Operations Donation'
    },
    reliefCenter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReliefCenter',
      default: null
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [0, 0],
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
    isAvailable: {
      type: Boolean,
      default: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User who logged this resource is required']
    },
    transactionHistory: [inventoryTransactionSchema]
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

// Pre-save hook: compute availableQuantity and maintain invariants
resourceSchema.pre('save', function (next) {
  if (this.isNew && this.availableQuantity === undefined) {
    this.availableQuantity = Math.max(0, this.quantity - (this.reservedQuantity || 0));
  }
  this.isAvailable = this.availableQuantity > 0;
  next();
});

// Indexes
resourceSchema.index({ location: '2dsphere' });
resourceSchema.index({ category: 1, isAvailable: 1 });
resourceSchema.index({ reliefCenter: 1 });
resourceSchema.index({ name: 'text', description: 'text' });

const Resource = mongoose.model('Resource', resourceSchema);

module.exports = Resource;
