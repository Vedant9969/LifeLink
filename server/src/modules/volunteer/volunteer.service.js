const VolunteerProfile = require('./volunteer.model');
const User = require('../auth/user.model');
const ReliefRequest = require('../relief/reliefRequest.model');
const { 
  ROLES, 
  VOLUNTEER_AVAILABILITY_STATUS, 
  SOCKET_EVENTS 
} = require('../../constants');
const { getIO } = require('../../config/socket');
const logger = require('../../config/logger');
const realtimeService = require('../realtime/realtime.service');

/**
 * Helper to emit Socket.IO events safely
 */
const emitSocketEvent = (eventName, data) => {
  try {
    const io = getIO();
    if (io) {
      io.emit(eventName, data);
      logger.debug(`Socket event emitted: ${eventName}`);
    }
  } catch (err) {
    logger.debug(`Socket emit skipped: ${err.message}`);
  }

  // Coordinate real-time room broadcasts & notification persistence
  realtimeService.handleVolunteerEvent(eventName, data).catch((err) => {
    logger.debug(`Realtime volunteer coordination error: ${err.message}`);
  });
};

/**
 * Calculate distance in kilometers between two GeoJSON points using the Haversine formula
 */
const calculateDistanceKm = (coords1, coords2) => {
  if (!coords1 || !coords2 || coords1.length < 2 || coords2.length < 2) return null;
  const [lon1, lat1] = coords1;
  const [lon2, lat2] = coords2;

  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
};

/**
 * Get or initialize own volunteer profile
 */
const getOwnProfile = async (userId) => {
  let profile = await VolunteerProfile.findOne({ userId }).populate(
    'userId',
    'name email phone organization role location isActive'
  );

  if (!profile) {
    // Check if user is volunteer before creating initial profile
    const user = await User.findById(userId);
    if (!user || user.role !== ROLES.VOLUNTEER) {
      const error = new Error('User is not registered as a volunteer');
      error.statusCode = 403;
      error.code = 'NOT_A_VOLUNTEER';
      throw error;
    }

    profile = new VolunteerProfile({
      userId,
      location: user.location || { type: 'Point', coordinates: [0, 0] },
      address: user.address || ''
    });
    await profile.save();
    profile = await VolunteerProfile.findById(profile._id).populate(
      'userId',
      'name email phone organization role location isActive'
    );
  }

  return profile;
};

/**
 * Create own volunteer profile
 */
const createOwnProfile = async (user, data) => {
  if (user.role !== ROLES.VOLUNTEER) {
    const error = new Error(`Role '${user.role}' is not authorized to create a volunteer profile. Only registered volunteers can create volunteer profiles.`);
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  const existingProfile = await VolunteerProfile.findOne({ userId: user._id });
  if (existingProfile) {
    const error = new Error('Volunteer profile already exists for this account');
    error.statusCode = 400;
    error.code = 'PROFILE_EXISTS';
    throw error;
  }

  const profileData = {
    userId: user._id,
    skills: data.skills || [],
    isAvailable: data.isAvailable !== undefined ? data.isAvailable : true,
    availabilityStatus: data.availabilityStatus || VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE,
    experience: data.experience ? data.experience.trim() : '',
    emergencyContact: data.emergencyContact ? data.emergencyContact.trim() : '',
    preferredAssistanceTypes: data.preferredAssistanceTypes || [],
    address: data.address ? data.address.trim() : user.address || ''
  };

  if (data.location && Array.isArray(data.location.coordinates)) {
    profileData.location = {
      type: 'Point',
      coordinates: data.location.coordinates
    };
  } else if (user.location && user.location.coordinates) {
    profileData.location = user.location;
  }

  const profile = new VolunteerProfile(profileData);
  await profile.save();

  const populated = await VolunteerProfile.findById(profile._id).populate(
    'userId',
    'name email phone organization role location isActive'
  );

  logger.info(`Volunteer profile created for user ${user._id} (${user.name})`);

  emitSocketEvent(SOCKET_EVENTS.VOLUNTEER_UPDATED, {
    volunteerId: profile._id,
    userId: user._id,
    name: user.name,
    availabilityStatus: profile.availabilityStatus
  });

  return populated;
};

/**
 * Update own volunteer profile
 */
const updateOwnProfile = async (user, data) => {
  if (user.role !== ROLES.VOLUNTEER) {
    const error = new Error(`Role '${user.role}' is not authorized to update a volunteer profile.`);
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  let profile = await VolunteerProfile.findOne({ userId: user._id });
  if (!profile) {
    // Create if missing
    return createOwnProfile(user, data);
  }

  if (data.skills !== undefined) profile.skills = data.skills;
  if (data.isAvailable !== undefined) profile.isAvailable = data.isAvailable;
  if (data.availabilityStatus !== undefined) profile.availabilityStatus = data.availabilityStatus;
  if (data.experience !== undefined) profile.experience = data.experience.trim();
  if (data.emergencyContact !== undefined) profile.emergencyContact = data.emergencyContact.trim();
  if (data.preferredAssistanceTypes !== undefined) profile.preferredAssistanceTypes = data.preferredAssistanceTypes;
  if (data.address !== undefined) profile.address = data.address.trim();

  if (data.location && Array.isArray(data.location.coordinates)) {
    profile.location = {
      type: 'Point',
      coordinates: data.location.coordinates
    };

    // Synchronize User model coordinates as well
    await User.findByIdAndUpdate(user._id, {
      location: profile.location,
      ...(data.address ? { address: data.address.trim() } : {})
    });
  }

  await profile.save();

  const populated = await VolunteerProfile.findById(profile._id).populate(
    'userId',
    'name email phone organization role location isActive'
  );

  logger.info(`Volunteer profile updated for user ${user._id}`);

  emitSocketEvent(SOCKET_EVENTS.VOLUNTEER_UPDATED, {
    volunteerId: profile._id,
    userId: user._id,
    name: user.name,
    availabilityStatus: profile.availabilityStatus
  });

  return populated;
};

/**
 * Quick toggle availability status
 */
const updateAvailability = async (user, { isAvailable, availabilityStatus }) => {
  if (user.role !== ROLES.VOLUNTEER) {
    const error = new Error(`Only registered volunteers can update their availability.`);
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  let profile = await VolunteerProfile.findOne({ userId: user._id });
  if (!profile) {
    profile = new VolunteerProfile({ userId: user._id });
  }

  if (isAvailable !== undefined) {
    profile.isAvailable = isAvailable;
    if (!isAvailable && profile.availabilityStatus === VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE) {
      profile.availabilityStatus = VOLUNTEER_AVAILABILITY_STATUS.UNAVAILABLE;
    } else if (isAvailable && profile.availabilityStatus === VOLUNTEER_AVAILABILITY_STATUS.UNAVAILABLE) {
      profile.availabilityStatus = VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE;
    }
  }

  if (availabilityStatus !== undefined) {
    profile.availabilityStatus = availabilityStatus;
    if (availabilityStatus === VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE) {
      profile.isAvailable = true;
    } else if (availabilityStatus === VOLUNTEER_AVAILABILITY_STATUS.UNAVAILABLE) {
      profile.isAvailable = false;
    }
  }

  await profile.save();

  emitSocketEvent(SOCKET_EVENTS.VOLUNTEER_AVAILABILITY_UPDATED, {
    volunteerId: profile._id,
    userId: user._id,
    isAvailable: profile.isAvailable,
    availabilityStatus: profile.availabilityStatus
  });

  return profile;
};

/**
 * Get volunteer by profile ID or User ID
 */
const getVolunteerById = async (id, requestingUser) => {
  // Try finding by profile ID or userId
  let profile = await VolunteerProfile.findOne({
    $or: [{ _id: id }, { userId: id }]
  }).populate('userId', 'name email phone organization role location isActive');

  if (!profile) {
    const error = new Error('Volunteer profile not found');
    error.statusCode = 404;
    error.code = 'VOLUNTEER_NOT_FOUND';
    throw error;
  }

  // Victim privacy scoping
  if (requestingUser.role === ROLES.VICTIM) {
    const isAssignedToVictimRelief = await ReliefRequest.exists({
      assignedTo: profile.userId._id,
      isDeleted: false
    });

    if (!isAssignedToVictimRelief) {
      const error = new Error('Access denied: You are not authorized to view this volunteer profile');
      error.statusCode = 403;
      error.code = 'FORBIDDEN_PROFILE_ACCESS';
      throw error;
    }
  }

  return profile;
};

/**
 * List volunteers with search and filtering
 */
const getVolunteers = async (query = {}, requestingUser) => {
  // Victims cannot browse unrestricted volunteer directory
  if (requestingUser.role === ROLES.VICTIM) {
    const error = new Error('Access denied: Victims are not permitted to access the operational volunteer directory');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_DIRECTORY_ACCESS';
    throw error;
  }

  const {
    skill,
    category,
    assistanceType,
    availabilityStatus,
    isAvailable,
    search,
    page = 1,
    limit = 20
  } = query;

  const filter = {};

  if (availabilityStatus) {
    filter.availabilityStatus = availabilityStatus;
  }

  if (isAvailable !== undefined) {
    filter.isAvailable = isAvailable === 'true' || isAvailable === true;
  }

  if (assistanceType) {
    filter.preferredAssistanceTypes = assistanceType;
  }

  if (category) {
    filter['skills.category'] = category;
  }

  if (skill) {
    filter['skills.name'] = { $regex: skill, $options: 'i' };
  }

  const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.max(1, parseInt(limit, 10));
  const take = Math.min(100, Math.max(1, parseInt(limit, 10)));

  let profiles = await VolunteerProfile.find(filter)
    .populate({
      path: 'userId',
      select: 'name email phone organization role location isActive',
      match: search
        ? {
            $or: [
              { name: { $regex: search, $options: 'i' } },
              { email: { $regex: search, $options: 'i' } }
            ]
          }
        : undefined
    })
    .sort({ totalAssignments: 1, createdAt: -1 })
    .skip(skip)
    .limit(take);

  // Filter out any where populate returned null (e.g. search mismatch on user)
  if (search) {
    profiles = profiles.filter((p) => p.userId !== null);
  }

  const total = await VolunteerProfile.countDocuments(filter);

  return {
    volunteers: profiles,
    meta: {
      total,
      page: parseInt(page, 10),
      limit: take,
      pages: Math.ceil(total / take)
    }
  };
};

/**
 * Find volunteers near coordinates using MongoDB $nearSphere
 */
const getNearbyVolunteers = async (query = {}, requestingUser) => {
  // Victims cannot perform proximity searches on volunteers
  if (requestingUser.role === ROLES.VICTIM) {
    const error = new Error('Access denied: Victims are not permitted to search volunteer proximity');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_PROXIMITY_SEARCH';
    throw error;
  }

  const {
    longitude,
    latitude,
    radius = 50000, // Default 50km
    skill,
    category,
    assistanceType,
    availableOnly = 'true'
  } = query;

  const lng = parseFloat(longitude);
  const lat = parseFloat(latitude);
  const maxDistance = parseFloat(radius);

  const filter = {
    location: {
      $nearSphere: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: maxDistance
      }
    }
  };

  if (availableOnly === 'true' || availableOnly === true) {
    filter.isAvailable = true;
    filter.availabilityStatus = VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE;
  }

  if (category) {
    filter['skills.category'] = category;
  }

  if (assistanceType) {
    filter.preferredAssistanceTypes = assistanceType;
  }

  if (skill) {
    filter['skills.name'] = { $regex: skill, $options: 'i' };
  }

  const volunteers = await VolunteerProfile.find(filter)
    .populate('userId', 'name email phone organization role location isActive')
    .limit(30);

  // Append calculated distance in km
  const volunteersWithDistance = volunteers.map((v) => {
    const vObj = v.toObject();
    vObj.distanceKm = calculateDistanceKm([lng, lat], v.location?.coordinates);
    return vObj;
  });

  return {
    volunteers: volunteersWithDistance,
    meta: {
      center: [lng, lat],
      radiusMeters: maxDistance,
      count: volunteersWithDistance.length
    }
  };
};

/**
 * Rule-based matching of available volunteers for a specific Relief Request
 */
const matchVolunteersForRelief = async (reliefRequestId, requestingUser) => {
  if (![ROLES.ADMIN, ROLES.NGO, ROLES.HOSPITAL].includes(requestingUser.role)) {
    const error = new Error(`Role '${requestingUser.role}' is not authorized to match volunteers for relief operations`);
    error.statusCode = 403;
    error.code = 'FORBIDDEN_ROLE';
    throw error;
  }

  const reliefRequest = await ReliefRequest.findOne({ _id: reliefRequestId, isDeleted: false });
  if (!reliefRequest) {
    const error = new Error('Relief request not found');
    error.statusCode = 404;
    error.code = 'RELIEF_REQUEST_NOT_FOUND';
    throw error;
  }

  const targetCoords = reliefRequest.location?.coordinates;
  const targetAssistance = reliefRequest.assistanceType;

  // Retrieve available volunteers
  const candidates = await VolunteerProfile.find({
    isAvailable: true,
    availabilityStatus: VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE
  }).populate('userId', 'name email phone organization role location isActive');

  // Filter out candidates with deleted/inactive accounts
  const activeCandidates = candidates.filter(
    (c) => c.userId && c.userId.isActive !== false && c.userId.role === ROLES.VOLUNTEER
  );

  // Score candidates
  const scored = activeCandidates.map((c) => {
    const candidate = c.toObject();
    let score = 0;
    const matchReasons = [];

    // 1. Skill compatibility match
    const hasCategorySkill = c.skills?.some(
      (s) => s.category.toLowerCase() === targetAssistance.toLowerCase()
    );
    const hasPreferredType = c.preferredAssistanceTypes?.includes(targetAssistance);

    if (hasCategorySkill || hasPreferredType) {
      score += 40;
      matchReasons.push(`Skills match '${targetAssistance}'`);
    }

    // 2. Distance scoring
    const distance = calculateDistanceKm(targetCoords, c.location?.coordinates);
    candidate.distanceKm = distance;

    if (distance !== null) {
      if (distance <= 10) {
        score += 35;
        matchReasons.push(`Very close (< 10km)`);
      } else if (distance <= 30) {
        score += 25;
        matchReasons.push(`Nearby (${distance}km)`);
      } else if (distance <= 60) {
        score += 15;
        matchReasons.push(`Regional (${distance}km)`);
      } else {
        score += 5;
        matchReasons.push(`${distance}km away`);
      }
    }

    // 3. Workload balancing (fewer active assignments preferred)
    const activeWorkload = Math.max(0, (c.totalAssignments || 0) - (c.completedAssignments || 0));
    candidate.activeWorkload = activeWorkload;

    if (activeWorkload === 0) {
      score += 25;
      matchReasons.push('No active assignments');
    } else if (activeWorkload === 1) {
      score += 10;
      matchReasons.push('1 current assignment');
    }

    candidate.matchScore = score;
    candidate.matchReasons = matchReasons;
    return candidate;
  });

  // Sort descending by score, ascending by distance
  scored.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    return (a.distanceKm || 9999) - (b.distanceKm || 9999);
  });

  return {
    reliefRequest: {
      _id: reliefRequest._id,
      title: reliefRequest.title,
      assistanceType: reliefRequest.assistanceType,
      priority: reliefRequest.priority,
      status: reliefRequest.status,
      location: reliefRequest.location
    },
    recommendedVolunteers: scored
  };
};

module.exports = {
  getOwnProfile,
  createOwnProfile,
  updateOwnProfile,
  updateAvailability,
  getVolunteerById,
  getVolunteers,
  getNearbyVolunteers,
  matchVolunteersForRelief
};
