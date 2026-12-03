/**
 * LifeLink System Constants & Enums
 */

const ROLES = {
  VICTIM: 'victim',
  VOLUNTEER: 'volunteer',
  NGO: 'ngo',
  HOSPITAL: 'hospital',
  ADMIN: 'admin'
};

const EMERGENCY_SEVERITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

const EMERGENCY_STATUS = {
  REPORTED: 'reported',
  UNDER_REVIEW: 'under_review',
  VERIFIED: 'verified',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  CANCELLED: 'cancelled',
  REJECTED: 'rejected'
};

const EMERGENCY_TYPE = {
  MEDICAL: 'medical',
  TRAPPED: 'trapped',
  FOOD_WATER: 'food_water',
  SHELTER: 'shelter',
  EVACUATION: 'evacuation',
  OTHER: 'other'
};

const RELIEF_PRIORITY = {
  P1_URGENT: 'P1_URGENT',
  P2_HIGH: 'P2_HIGH',
  P3_NORMAL: 'P3_NORMAL'
};

const RELIEF_REQUEST_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  FULFILLED: 'fulfilled',
  CLOSED: 'closed',
  CANCELLED: 'cancelled'
};

const ASSISTANCE_TYPE = {
  MEDICAL: 'medical',
  FOOD: 'food',
  WATER: 'water',
  SHELTER: 'shelter',
  RESCUE: 'rescue',
  TRANSPORTATION: 'transportation',
  EVACUATION: 'evacuation',
  CLOTHING: 'clothing',
  OTHER: 'other'
};

const ASSIGNMENT_STATUS = {
  ASSIGNED: 'assigned',
  ACCEPTED: 'accepted',
  EN_ROUTE: 'en_route',
  ON_SITE: 'on_site',
  COMPLETED: 'completed',
  DECLINED: 'declined'
};

const VOLUNTEER_AVAILABILITY = {
  AVAILABLE: 'available',
  ON_DUTY: 'on_duty',
  OFFLINE: 'offline'
};

const VOLUNTEER_AVAILABILITY_STATUS = {
  AVAILABLE: 'available',
  UNAVAILABLE: 'unavailable',
  BUSY: 'busy'
};

const SKILL_CATEGORIES = {
  MEDICAL: 'medical',
  RESCUE: 'rescue',
  EVACUATION: 'evacuation',
  FOOD_DISTRIBUTION: 'food_distribution',
  TRANSPORTATION: 'transportation',
  SHELTER_SUPPORT: 'shelter_support',
  FIRST_AID: 'first_aid',
  SEARCH_AND_RESCUE: 'search_and_rescue',
  LOGISTICS: 'logistics',
  COMMUNICATION: 'communication',
  OTHER: 'other'
};

const RESOURCE_CATEGORY = {
  FOOD: 'food',
  WATER: 'water',
  MEDICINE: 'medicine',
  MEDICAL_EQUIPMENT: 'medical_equipment',
  CLOTHING: 'clothing',
  SHELTER: 'shelter',
  HYGIENE: 'hygiene',
  RESCUE_EQUIPMENT: 'rescue_equipment',
  TRANSPORTATION: 'transportation',
  FUEL: 'fuel',
  COMMUNICATION: 'communication',
  OTHER: 'other'
};

const RESOURCE_CONDITION = {
  NEW: 'new',
  GOOD: 'good',
  FAIR: 'fair',
  EXPIRING_SOON: 'expiring_soon'
};

const INVENTORY_OPERATION = {
  STOCK_ADDED: 'stock_added',
  STOCK_RESERVED: 'stock_reserved',
  RESERVATION_RELEASED: 'reservation_released',
  STOCK_DISTRIBUTED: 'stock_distributed',
  STOCK_ADJUSTED: 'stock_adjusted'
};

const RESOURCE_ALLOCATION_STATUS = {
  RESERVED: 'reserved',
  DISPATCHED: 'dispatched',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled'
};

const RELIEF_CENTER_TYPE = {
  SHELTER: 'shelter',
  MEDICAL: 'medical',
  DISTRIBUTION: 'distribution',
  WAREHOUSE: 'warehouse',
  EVACUATION: 'evacuation',
  COMMAND_CENTER: 'command_center',
  MULTIPURPOSE: 'multipurpose'
};

const RELIEF_CENTER_STATUS = {
  ACTIVE: 'active',
  TEMPORARILY_CLOSED: 'temporarily_closed',
  FULL: 'full',
  INACTIVE: 'inactive',
  OPEN: 'open',
  CLOSED: 'closed',
  NEAR_CAPACITY: 'near_capacity'
};

const NOTIFICATION_TYPE = {
  EMERGENCY_CREATED: 'emergency_created',
  EMERGENCY_STATUS_CHANGED: 'emergency_status_changed',
  RELIEF_REQUEST_CREATED: 'relief_request_created',
  RELIEF_REQUEST_STATUS_CHANGED: 'relief_request_status_changed',
  VOLUNTEER_ASSIGNED: 'volunteer_assigned',
  VOLUNTEER_ASSIGNMENT_UPDATED: 'volunteer_assignment_updated',
  RESOURCE_ALLOCATED: 'resource_allocated',
  RESOURCE_STOCK_WARNING: 'resource_stock_warning',
  RESOURCE_DISTRIBUTED: 'resource_distributed',
  RELIEF_CENTER_CAPACITY_WARNING: 'relief_center_capacity_warning',
  RELIEF_CENTER_UPDATED: 'relief_center_updated',
  SYSTEM: 'system'
};

const NOTIFICATION_SEVERITY = {
  INFO: 'info',
  SUCCESS: 'success',
  WARNING: 'warning',
  CRITICAL: 'critical'
};

const SOCKET_EVENTS = {
  CONNECT: 'connection',
  DISCONNECT: 'disconnect',
  JOIN_ROOM: 'join_room',
  LEAVE_ROOM: 'leave_room',
  ROOM_JOINED: 'room_joined',
  EMERGENCY_REPORTED: 'emergency_reported',
  EMERGENCY_UPDATED: 'emergency_updated',
  EMERGENCY_STATUS_UPDATED: 'emergency_status_updated',
  RELIEF_REQUEST_CREATED: 'relief_request_created',
  RELIEF_REQUEST_UPDATED: 'relief_request_updated',
  RELIEF_REQUEST_STATUS_UPDATED: 'relief_request_status_updated',
  ASSIGNMENT_CREATED: 'assignment_created',
  ASSIGNMENT_STATUS_UPDATED: 'assignment_status_updated',
  VOLUNTEER_UPDATED: 'volunteer_updated',
  VOLUNTEER_AVAILABILITY_UPDATED: 'volunteer_availability_updated',
  VOLUNTEER_ASSIGNED: 'volunteer_assigned',
  VOLUNTEER_ASSIGNMENT_UPDATED: 'volunteer_assignment_updated',
  RESOURCE_UPDATED: 'resource_updated',
  RESOURCE_STOCK_UPDATED: 'resource_stock_updated',
  RESOURCE_ALLOCATED: 'resource_allocated',
  RESOURCE_DISTRIBUTED: 'resource_distributed',
  RELIEF_CENTER_UPDATED: 'relief_center_updated',
  RELIEF_CENTER_CAPACITY_UPDATED: 'relief_center_capacity_updated',
  LOCATION_UPDATE: 'location_update',
  NOTIFICATION_RECEIVED: 'notification_received',
  NOTIFICATION_CREATED: 'notification_created'
};

module.exports = {
  ROLES,
  EMERGENCY_SEVERITY,
  EMERGENCY_STATUS,
  EMERGENCY_TYPE,
  RELIEF_PRIORITY,
  RELIEF_REQUEST_STATUS,
  ASSISTANCE_TYPE,
  ASSIGNMENT_STATUS,
  VOLUNTEER_AVAILABILITY,
  VOLUNTEER_AVAILABILITY_STATUS,
  SKILL_CATEGORIES,
  RESOURCE_CATEGORY,
  RESOURCE_CONDITION,
  INVENTORY_OPERATION,
  RESOURCE_ALLOCATION_STATUS,
  RELIEF_CENTER_TYPE,
  RELIEF_CENTER_STATUS,
  NOTIFICATION_TYPE,
  NOTIFICATION_SEVERITY,
  SOCKET_EVENTS
};
