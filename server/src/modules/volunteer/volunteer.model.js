const mongoose = require('mongoose');
const { 
  VOLUNTEER_AVAILABILITY_STATUS, 
  SKILL_CATEGORIES, 
  ASSISTANCE_TYPE 
} = require('../../constants');

const volunteerSkillSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Skill name is required'],
      trim: true,
      maxlength: [100, 'Skill name cannot exceed 100 characters']
    },
    category: {
      type: String,
      required: [true, 'Skill category is required'],
      enum: {
        values: Object.values(SKILL_CATEGORIES),
        message: 'Invalid skill category'
      },
      default: SKILL_CATEGORIES.OTHER
    },
    proficiency: {
      type: String,
      enum: {
        values: ['beginner', 'intermediate', 'expert'],
        message: 'Proficiency must be beginner, intermediate, or expert'
      },
      default: 'intermediate'
    }
  },
  { _id: true }
);

const volunteerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true
    },
    skills: {
      type: [volunteerSkillSchema],
      default: []
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    availabilityStatus: {
      type: String,
      enum: {
        values: Object.values(VOLUNTEER_AVAILABILITY_STATUS),
        message: 'Invalid availability status. Must be available, unavailable, or busy'
      },
      default: VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE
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
          message: 'Invalid GeoJSON coordinates. Longitude must be between -180 and 180, Latitude between -90 and 90.'
        }
      }
    },
    address: {
      type: String,
      trim: true,
      default: ''
    },
    experience: {
      type: String,
      trim: true,
      default: ''
    },
    emergencyContact: {
      type: String,
      trim: true,
      default: ''
    },
    preferredAssistanceTypes: {
      type: [String],
      enum: {
        values: Object.values(ASSISTANCE_TYPE),
        message: 'Invalid preferred assistance type'
      },
      default: []
    },
    totalAssignments: {
      type: Number,
      default: 0,
      min: [0, 'Total assignments cannot be negative']
    },
    completedAssignments: {
      type: Number,
      default: 0,
      min: [0, 'Completed assignments cannot be negative']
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

// Cloud geospatial indexing
volunteerProfileSchema.index({ location: '2dsphere' });
volunteerProfileSchema.index({ availabilityStatus: 1, isAvailable: 1 });
volunteerProfileSchema.index({ preferredAssistanceTypes: 1 });
volunteerProfileSchema.index({ 'skills.category': 1 });

const VolunteerProfile = mongoose.model('VolunteerProfile', volunteerProfileSchema);

module.exports = VolunteerProfile;
