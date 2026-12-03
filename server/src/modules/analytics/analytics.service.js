const mongoose = require('mongoose');
const Emergency = require('../emergency/emergency.model');
const ReliefRequest = require('../relief/reliefRequest.model');
const VolunteerProfile = require('../volunteer/volunteer.model');
const Resource = require('../resource/resource.model');
const ReliefCenter = require('../reliefCenter/reliefCenter.model');
const Notification = require('../notification/notification.model');
const {
  EMERGENCY_STATUS,
  EMERGENCY_SEVERITY,
  EMERGENCY_TYPE,
  RELIEF_REQUEST_STATUS,
  RELIEF_PRIORITY,
  ASSISTANCE_TYPE,
  VOLUNTEER_AVAILABILITY_STATUS,
  SKILL_CATEGORIES,
  RESOURCE_CATEGORY,
  RELIEF_CENTER_TYPE,
  RELIEF_CENTER_STATUS
} = require('../../constants');

/**
 * 1. Command Center High-Level Dashboard KPIs
 */
const getDashboardSummary = async () => {
  // Query 1: Emergencies KPI facet
  const emergencyPromise = Emergency.aggregate([
    { $match: { isDeleted: false } },
    {
      $facet: {
        total: [{ $count: 'count' }],
        active: [
          {
            $match: {
              status: {
                $nin: [
                  EMERGENCY_STATUS.RESOLVED,
                  EMERGENCY_STATUS.CANCELLED,
                  EMERGENCY_STATUS.REJECTED
                ]
              }
            }
          },
          { $count: 'count' }
        ],
        critical: [
          {
            $match: {
              severity: EMERGENCY_SEVERITY.CRITICAL,
              status: {
                $nin: [
                  EMERGENCY_STATUS.RESOLVED,
                  EMERGENCY_STATUS.CANCELLED,
                  EMERGENCY_STATUS.REJECTED
                ]
              }
            }
          },
          { $count: 'count' }
        ],
        high: [
          {
            $match: {
              severity: EMERGENCY_SEVERITY.HIGH,
              status: {
                $nin: [
                  EMERGENCY_STATUS.RESOLVED,
                  EMERGENCY_STATUS.CANCELLED,
                  EMERGENCY_STATUS.REJECTED
                ]
              }
            }
          },
          { $count: 'count' }
        ],
        resolved: [
          { $match: { status: EMERGENCY_STATUS.RESOLVED } },
          { $count: 'count' }
        ]
      }
    }
  ]);

  // Query 2: Relief Requests KPI facet
  const reliefPromise = ReliefRequest.aggregate([
    { $match: { isDeleted: false } },
    {
      $facet: {
        total: [{ $count: 'count' }],
        pending: [
          { $match: { status: RELIEF_REQUEST_STATUS.PENDING } },
          { $count: 'count' }
        ],
        active: [
          {
            $match: {
              status: {
                $in: [
                  RELIEF_REQUEST_STATUS.PENDING,
                  RELIEF_REQUEST_STATUS.APPROVED,
                  RELIEF_REQUEST_STATUS.ASSIGNED,
                  RELIEF_REQUEST_STATUS.IN_PROGRESS
                ]
              }
            }
          },
          { $count: 'count' }
        ],
        fulfilled: [
          { $match: { status: RELIEF_REQUEST_STATUS.FULFILLED } },
          { $count: 'count' }
        ]
      }
    }
  ]);

  // Query 3: Volunteers KPI facet
  const volunteerPromise = VolunteerProfile.aggregate([
    {
      $facet: {
        total: [{ $count: 'count' }],
        available: [
          { $match: { availabilityStatus: VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE, isAvailable: true } },
          { $count: 'count' }
        ],
        busy: [
          { $match: { availabilityStatus: VOLUNTEER_AVAILABILITY_STATUS.BUSY } },
          { $count: 'count' }
        ],
        unavailable: [
          { $match: { availabilityStatus: VOLUNTEER_AVAILABILITY_STATUS.UNAVAILABLE } },
          { $count: 'count' }
        ],
        activeAssignments: [
          { $unwind: '$assignedTasks' },
          { $match: { 'assignedTasks.status': { $in: ['assigned', 'in_progress', 'accepted', 'on_site'] } } },
          { $count: 'count' }
        ]
      }
    }
  ]);

  // Query 4: Resources KPI facet
  const resourcePromise = Resource.aggregate([
    {
      $facet: {
        total: [{ $count: 'count' }],
        totals: [
          {
            $group: {
              _id: null,
              totalStock: { $sum: '$quantity' },
              totalAvailableStock: { $sum: '$availableQuantity' },
              totalReservedStock: { $sum: '$reservedQuantity' }
            }
          }
        ],
        lowStock: [
          {
            $match: {
              $expr: { $lte: ['$availableQuantity', '$minimumStockLevel'] }
            }
          },
          { $count: 'count' }
        ],
        zeroStock: [
          { $match: { availableQuantity: { $lte: 0 } } },
          { $count: 'count' }
        ]
      }
    }
  ]);

  // Query 5: Relief Centers KPI facet
  const reliefCenterPromise = ReliefCenter.aggregate([
    { $match: { isActive: true } },
    {
      $facet: {
        total: [{ $count: 'count' }],
        active: [
          { $match: { status: { $ne: RELIEF_CENTER_STATUS.INACTIVE } } },
          { $count: 'count' }
        ],
        full: [
          {
            $match: {
              $or: [
                { status: RELIEF_CENTER_STATUS.FULL },
                { availableCapacity: { $lte: 0 } },
                { $expr: { $gte: ['$currentOccupancy', '$capacity'] } }
              ]
            }
          },
          { $count: 'count' }
        ],
        capacityTotals: [
          {
            $group: {
              _id: null,
              totalCapacity: { $sum: '$capacity' },
              totalOccupancy: { $sum: '$currentOccupancy' },
              totalAvailableCapacity: { $sum: '$availableCapacity' }
            }
          }
        ]
      }
    }
  ]);

  const [
    emergencyResult,
    reliefResult,
    volunteerResult,
    resourceResult,
    reliefCenterResult
  ] = await Promise.all([
    emergencyPromise,
    reliefPromise,
    volunteerPromise,
    resourcePromise,
    reliefCenterPromise
  ]);

  // Format Emergencies KPI
  const emFacet = emergencyResult[0] || {};
  const emergencies = {
    total: emFacet.total?.[0]?.count || 0,
    active: emFacet.active?.[0]?.count || 0,
    critical: emFacet.critical?.[0]?.count || 0,
    high: emFacet.high?.[0]?.count || 0,
    resolved: emFacet.resolved?.[0]?.count || 0
  };

  // Format Relief Requests KPI
  const rrFacet = reliefResult[0] || {};
  const reliefRequests = {
    total: rrFacet.total?.[0]?.count || 0,
    pending: rrFacet.pending?.[0]?.count || 0,
    active: rrFacet.active?.[0]?.count || 0,
    fulfilled: rrFacet.fulfilled?.[0]?.count || 0
  };

  // Format Volunteers KPI
  const volFacet = volunteerResult[0] || {};
  const volunteers = {
    total: volFacet.total?.[0]?.count || 0,
    available: volFacet.available?.[0]?.count || 0,
    busy: volFacet.busy?.[0]?.count || 0,
    unavailable: volFacet.unavailable?.[0]?.count || 0,
    activeAssignments: volFacet.activeAssignments?.[0]?.count || 0
  };

  // Format Resources KPI
  const resFacet = resourceResult[0] || {};
  const resTotals = resFacet.totals?.[0] || {};
  const resources = {
    totalResources: resFacet.total?.[0]?.count || 0,
    totalStock: resTotals.totalStock || 0,
    totalAvailableStock: resTotals.totalAvailableStock || 0,
    totalReservedStock: resTotals.totalReservedStock || 0,
    lowStockCount: resFacet.lowStock?.[0]?.count || 0,
    zeroStockCount: resFacet.zeroStock?.[0]?.count || 0
  };

  // Format Relief Centers KPI
  const rcFacet = reliefCenterResult[0] || {};
  const rcCap = rcFacet.capacityTotals?.[0] || {};
  const totalCapacity = rcCap.totalCapacity || 0;
  const totalOccupancy = rcCap.totalOccupancy || 0;
  const occupancyRate = totalCapacity > 0 ? Math.round((totalOccupancy / totalCapacity) * 100) : 0;

  const reliefCenters = {
    totalCenters: rcFacet.total?.[0]?.count || 0,
    activeCenters: rcFacet.active?.[0]?.count || 0,
    fullCenters: rcFacet.full?.[0]?.count || 0,
    totalCapacity,
    totalOccupancy,
    availableCapacity: rcCap.totalAvailableCapacity || 0,
    occupancyRate
  };

  return {
    emergencies,
    reliefRequests,
    volunteers,
    resources,
    reliefCenters,
    generatedAt: new Date()
  };
};

/**
 * 2. Emergency Analytics & Distributions
 */
const getEmergencyAnalytics = async (filters = {}) => {
  const match = { isDeleted: false };

  if (filters.from || filters.to) {
    match.createdAt = {};
    if (filters.from) match.createdAt.$gte = new Date(filters.from);
    if (filters.to) match.createdAt.$lte = new Date(filters.to);
  }

  if (filters.severity) {
    match.severity = filters.severity;
  }

  if (filters.status) {
    match.status = filters.status;
  }

  const [distributions, trends] = await Promise.all([
    Emergency.aggregate([
      { $match: match },
      {
        $facet: {
          byStatus: [
            { $group: { _id: '$status', count: { $sum: 1 } } }
          ],
          bySeverity: [
            { $group: { _id: '$severity', count: { $sum: 1 } } }
          ],
          byType: [
            { $group: { _id: '$emergencyType', count: { $sum: 1 } } }
          ],
          summary: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                totalPeopleAffected: { $sum: '$peopleAffected' }
              }
            }
          ]
        }
      }
    ]),

    // 14-day daily incident trend
    Emergency.aggregate([
      {
        $match: {
          isDeleted: false,
          createdAt: { $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 },
          criticalCount: {
            $sum: { $cond: [{ $eq: ['$severity', EMERGENCY_SEVERITY.CRITICAL] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ])
  ]);

  const facet = distributions[0] || {};

  // Build complete status map
  const statusDistribution = Object.values(EMERGENCY_STATUS).reduce((acc, status) => {
    acc[status] = 0;
    return acc;
  }, {});
  facet.byStatus?.forEach((s) => {
    if (s._id) statusDistribution[s._id] = s.count;
  });

  // Build complete severity map
  const severityDistribution = Object.values(EMERGENCY_SEVERITY).reduce((acc, sev) => {
    acc[sev] = 0;
    return acc;
  }, {});
  facet.bySeverity?.forEach((s) => {
    if (s._id) severityDistribution[s._id] = s.count;
  });

  // Build complete emergency type map
  const typeDistribution = Object.values(EMERGENCY_TYPE).reduce((acc, type) => {
    acc[type] = 0;
    return acc;
  }, {});
  facet.byType?.forEach((t) => {
    if (t._id) typeDistribution[t._id] = t.count;
  });

  const total = facet.summary?.[0]?.total || 0;
  const totalPeopleAffected = facet.summary?.[0]?.totalPeopleAffected || 0;

  // Active count
  const activeCount = Object.entries(statusDistribution).reduce((sum, [st, count]) => {
    if (![EMERGENCY_STATUS.RESOLVED, EMERGENCY_STATUS.CANCELLED, EMERGENCY_STATUS.REJECTED].includes(st)) {
      return sum + count;
    }
    return sum;
  }, 0);

  return {
    summary: {
      total,
      active: activeCount,
      resolved: statusDistribution[EMERGENCY_STATUS.RESOLVED] || 0,
      critical: severityDistribution[EMERGENCY_SEVERITY.CRITICAL] || 0,
      high: severityDistribution[EMERGENCY_SEVERITY.HIGH] || 0,
      totalPeopleAffected
    },
    statusDistribution,
    severityDistribution,
    typeDistribution,
    trends: trends.map((t) => ({ date: t._id, count: t.count, critical: t.criticalCount }))
  };
};

/**
 * 3. Relief Request Analytics
 */
const getReliefRequestAnalytics = async (filters = {}) => {
  const match = { isDeleted: false };

  if (filters.from || filters.to) {
    match.createdAt = {};
    if (filters.from) match.createdAt.$gte = new Date(filters.from);
    if (filters.to) match.createdAt.$lte = new Date(filters.to);
  }

  const [distributions, trends] = await Promise.all([
    ReliefRequest.aggregate([
      { $match: match },
      {
        $facet: {
          byStatus: [
            { $group: { _id: '$status', count: { $sum: 1 } } }
          ],
          byAssistanceType: [
            { $group: { _id: '$assistanceType', count: { $sum: 1 } } }
          ],
          byPriority: [
            { $group: { _id: '$priority', count: { $sum: 1 } } }
          ],
          summary: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 }
              }
            }
          ]
        }
      }
    ]),

    ReliefRequest.aggregate([
      {
        $match: {
          isDeleted: false,
          createdAt: { $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ])
  ]);

  const facet = distributions[0] || {};

  // Complete status map
  const statusDistribution = Object.values(RELIEF_REQUEST_STATUS).reduce((acc, st) => {
    acc[st] = 0;
    return acc;
  }, {});
  facet.byStatus?.forEach((s) => {
    if (s._id) statusDistribution[s._id] = s.count;
  });

  // Complete assistance type map
  const assistanceTypeDistribution = Object.values(ASSISTANCE_TYPE).reduce((acc, type) => {
    acc[type] = 0;
    return acc;
  }, {});
  facet.byAssistanceType?.forEach((a) => {
    if (a._id) assistanceTypeDistribution[a._id] = a.count;
  });

  // Priority map
  const priorityDistribution = Object.values(RELIEF_PRIORITY).reduce((acc, p) => {
    acc[p] = 0;
    return acc;
  }, {});
  facet.byPriority?.forEach((p) => {
    if (p._id) priorityDistribution[p._id] = p.count;
  });

  const total = facet.summary?.[0]?.total || 0;

  return {
    summary: {
      total,
      pending: statusDistribution[RELIEF_REQUEST_STATUS.PENDING] || 0,
      approved: statusDistribution[RELIEF_REQUEST_STATUS.APPROVED] || 0,
      assigned: statusDistribution[RELIEF_REQUEST_STATUS.ASSIGNED] || 0,
      in_progress: statusDistribution[RELIEF_REQUEST_STATUS.IN_PROGRESS] || 0,
      fulfilled: statusDistribution[RELIEF_REQUEST_STATUS.FULFILLED] || 0,
      closed: statusDistribution[RELIEF_REQUEST_STATUS.CLOSED] || 0,
      cancelled: statusDistribution[RELIEF_REQUEST_STATUS.CANCELLED] || 0
    },
    statusDistribution,
    assistanceTypeDistribution,
    priorityDistribution,
    trends: trends.map((t) => ({ date: t._id, count: t.count }))
  };
};

/**
 * 4. Volunteer Analytics
 */
const getVolunteerAnalytics = async () => {
  const result = await VolunteerProfile.aggregate([
    {
      $facet: {
        byAvailability: [
          { $group: { _id: '$availabilityStatus', count: { $sum: 1 } } }
        ],
        bySkill: [
          { $unwind: { path: '$skills', preserveNullAndEmptyArrays: false } },
          { $group: { _id: '$skills.category', count: { $sum: 1 } } }
        ],
        summary: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 }
            }
          }
        ],
        deployments: [
          { $unwind: { path: '$deploymentHistory', preserveNullAndEmptyArrays: false } },
          { $count: 'count' }
        ]
      }
    }
  ]);

  const facet = result[0] || {};

  const availabilityDistribution = Object.values(VOLUNTEER_AVAILABILITY_STATUS).reduce((acc, st) => {
    acc[st] = 0;
    return acc;
  }, {});
  facet.byAvailability?.forEach((a) => {
    if (a._id) availabilityDistribution[a._id] = a.count;
  });

  const skillsDistribution = Object.values(SKILL_CATEGORIES).reduce((acc, cat) => {
    acc[cat] = 0;
    return acc;
  }, {});
  facet.bySkill?.forEach((s) => {
    if (s._id) skillsDistribution[s._id] = s.count;
  });

  const total = facet.summary?.[0]?.total || 0;
  const completedDeployments = facet.deployments?.[0]?.count || 0;

  return {
    summary: {
      total,
      available: availabilityDistribution[VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE] || 0,
      busy: availabilityDistribution[VOLUNTEER_AVAILABILITY_STATUS.BUSY] || 0,
      unavailable: availabilityDistribution[VOLUNTEER_AVAILABILITY_STATUS.UNAVAILABLE] || 0,
      completedDeployments
    },
    availabilityDistribution,
    skillsDistribution
  };
};

/**
 * 5. Resource Analytics & Low-Stock Alerts
 */
const getResourceAnalytics = async () => {
  const [facetResult, lowStockItems] = await Promise.all([
    Resource.aggregate([
      {
        $facet: {
          byCategory: [
            {
              $group: {
                _id: '$category',
                count: { $sum: 1 },
                totalQuantity: { $sum: '$quantity' },
                availableQuantity: { $sum: '$availableQuantity' }
              }
            }
          ],
          summary: [
            {
              $group: {
                _id: null,
                totalResources: { $sum: 1 },
                totalStock: { $sum: '$quantity' },
                totalAvailable: { $sum: '$availableQuantity' },
                totalReserved: { $sum: '$reservedQuantity' }
              }
            }
          ],
          lowStockCount: [
            {
              $match: {
                $expr: { $lte: ['$availableQuantity', '$minimumStockLevel'] }
              }
            },
            { $count: 'count' }
          ],
          zeroStockCount: [
            { $match: { availableQuantity: { $lte: 0 } } },
            { $count: 'count' }
          ]
        }
      }
    ]),

    Resource.find({
      $expr: { $lte: ['$availableQuantity', '$minimumStockLevel'] }
    })
      .select('name category quantity availableQuantity reservedQuantity minimumStockLevel unit condition reliefCenter location')
      .populate('reliefCenter', 'name address')
      .sort({ availableQuantity: 1 })
      .limit(20)
  ]);

  const facet = facetResult[0] || {};
  const summary = facet.summary?.[0] || {};

  const categoryDistribution = Object.values(RESOURCE_CATEGORY).reduce((acc, cat) => {
    acc[cat] = { count: 0, totalQuantity: 0, availableQuantity: 0 };
    return acc;
  }, {});

  facet.byCategory?.forEach((c) => {
    if (c._id) {
      categoryDistribution[c._id] = {
        count: c.count,
        totalQuantity: c.totalQuantity,
        availableQuantity: c.availableQuantity
      };
    }
  });

  return {
    summary: {
      totalResources: summary.totalResources || 0,
      totalStock: summary.totalStock || 0,
      totalAvailable: summary.totalAvailable || 0,
      totalReserved: summary.totalReserved || 0,
      lowStockCount: facet.lowStockCount?.[0]?.count || 0,
      zeroStockCount: facet.zeroStockCount?.[0]?.count || 0
    },
    categoryDistribution,
    lowStockItems
  };
};

/**
 * 6. Relief Center Analytics & Capacity Alerts
 */
const getReliefCenterAnalytics = async () => {
  const [facetResult, capacityAlerts] = await Promise.all([
    ReliefCenter.aggregate([
      { $match: { isActive: true } },
      {
        $facet: {
          byType: [
            {
              $group: {
                _id: '$centerType',
                count: { $sum: 1 },
                capacity: { $sum: '$capacity' },
                occupancy: { $sum: '$currentOccupancy' }
              }
            }
          ],
          byStatus: [
            { $group: { _id: '$status', count: { $sum: 1 } } }
          ],
          summary: [
            {
              $group: {
                _id: null,
                totalCenters: { $sum: 1 },
                totalCapacity: { $sum: '$capacity' },
                totalOccupancy: { $sum: '$currentOccupancy' },
                availableCapacity: { $sum: '$availableCapacity' }
              }
            }
          ],
          fullCount: [
            {
              $match: {
                $or: [
                  { status: RELIEF_CENTER_STATUS.FULL },
                  { availableCapacity: { $lte: 0 } },
                  { $expr: { $gte: ['$currentOccupancy', '$capacity'] } }
                ]
              }
            },
            { $count: 'count' }
          ]
        }
      }
    ]),

    // Centers that are full or >= 80% occupancy
    ReliefCenter.find({
      isActive: true,
      $or: [
        { status: RELIEF_CENTER_STATUS.FULL },
        { availableCapacity: { $lte: 0 } },
        {
          $expr: {
            $gte: [
              '$currentOccupancy',
              { $multiply: ['$capacity', 0.8] }
            ]
          }
        }
      ]
    })
      .select('name centerType address capacity currentOccupancy availableCapacity status contactPhone operatingHours location')
      .sort({ currentOccupancy: -1 })
      .limit(20)
  ]);

  const facet = facetResult[0] || {};
  const summary = facet.summary?.[0] || {};
  const totalCapacity = summary.totalCapacity || 0;
  const totalOccupancy = summary.totalOccupancy || 0;
  const overallOccupancyRate = totalCapacity > 0 ? Math.round((totalOccupancy / totalCapacity) * 100) : 0;

  const typeDistribution = Object.values(RELIEF_CENTER_TYPE).reduce((acc, type) => {
    acc[type] = { count: 0, capacity: 0, occupancy: 0 };
    return acc;
  }, {});
  facet.byType?.forEach((t) => {
    if (t._id) {
      typeDistribution[t._id] = {
        count: t.count,
        capacity: t.capacity,
        occupancy: t.occupancy
      };
    }
  });

  const statusDistribution = Object.values(RELIEF_CENTER_STATUS).reduce((acc, st) => {
    acc[st] = 0;
    return acc;
  }, {});
  facet.byStatus?.forEach((s) => {
    if (s._id) statusDistribution[s._id] = s.count;
  });

  return {
    summary: {
      totalCenters: summary.totalCenters || 0,
      totalCapacity,
      totalOccupancy,
      availableCapacity: summary.availableCapacity || 0,
      overallOccupancyRate,
      fullCenters: facet.fullCount?.[0]?.count || 0
    },
    typeDistribution,
    statusDistribution,
    capacityAlerts
  };
};

/**
 * 7. Operational Activity Audit Timeline
 * Assembles unified chronological activities across emergencies, relief requests, and notifications
 */
const getActivityTimeline = async ({ page = 1, limit = 20 } = {}) => {
  const take = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const skip = (Math.max(1, parseInt(page, 10)) - 1) * take;

  const [emergencies, reliefRequests, notifications] = await Promise.all([
    Emergency.find({ isDeleted: false })
      .sort({ updatedAt: -1 })
      .limit(take)
      .populate('reportedBy', 'name role')
      .select('title emergencyType severity status updatedAt createdAt statusHistory reportedBy'),

    ReliefRequest.find({ isDeleted: false })
      .sort({ updatedAt: -1 })
      .limit(take)
      .populate('requestedBy', 'name role')
      .populate('assignedTo', 'name role')
      .select('title assistanceType priority status updatedAt createdAt statusHistory requestedBy assignedTo'),

    Notification.find()
      .sort({ createdAt: -1 })
      .limit(take)
      .select('type title message severity entityType entityId createdAt')
  ]);

  const activities = [];

  // Map emergency events
  emergencies.forEach((em) => {
    activities.push({
      id: `em_${em._id}`,
      entityType: 'emergency',
      entityId: em._id,
      action: em.status === EMERGENCY_STATUS.REPORTED ? 'emergency_reported' : 'emergency_status_updated',
      title: em.title,
      description: `Incident [${em.emergencyType}/${em.severity}] status is ${em.status.toUpperCase()}`,
      severity: em.severity,
      status: em.status,
      timestamp: em.updatedAt || em.createdAt,
      actor: em.reportedBy ? { name: em.reportedBy.name, role: em.reportedBy.role } : null
    });
  });

  // Map relief request events
  reliefRequests.forEach((rr) => {
    activities.push({
      id: `rr_${rr._id}`,
      entityType: 'relief_request',
      entityId: rr._id,
      action: rr.status === RELIEF_REQUEST_STATUS.PENDING ? 'relief_request_created' : 'relief_request_updated',
      title: rr.title,
      description: `Relief Request (${rr.priority}) for ${rr.assistanceType} is ${rr.status.toUpperCase()}`,
      severity: rr.priority === RELIEF_PRIORITY.P1_URGENT ? 'critical' : 'info',
      status: rr.status,
      timestamp: rr.updatedAt || rr.createdAt,
      actor: rr.assignedTo 
        ? { name: rr.assignedTo.name, role: rr.assignedTo.role } 
        : (rr.requestedBy ? { name: rr.requestedBy.name, role: rr.requestedBy.role } : null)
    });
  });

  // Map high-priority notifications
  notifications.forEach((notif) => {
    activities.push({
      id: `notif_${notif._id}`,
      entityType: notif.entityType || 'notification',
      entityId: notif.entityId || notif._id,
      action: notif.type,
      title: notif.title,
      description: notif.message,
      severity: notif.severity,
      status: 'dispatched',
      timestamp: notif.createdAt,
      actor: { name: 'System Coordinator', role: 'system' }
    });
  });

  // Sort all activities chronologically descending
  activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const total = activities.length;
  const paginatedActivities = activities.slice(skip, skip + take);

  return {
    activities: paginatedActivities,
    meta: {
      total,
      page: parseInt(page, 10),
      limit: take,
      pages: Math.ceil(total / take)
    }
  };
};

/**
 * 8. Map Geospatial Entities Bundler
 * Fetches lightweight operational data for Leaflet Command Center Map
 */
const getMapEntities = async (filters = {}) => {
  const [emergencies, reliefCenters, resources, volunteers] = await Promise.all([
    // Active emergencies with coordinates
    Emergency.find({
      isDeleted: false,
      status: {
        $nin: [
          EMERGENCY_STATUS.RESOLVED,
          EMERGENCY_STATUS.CANCELLED,
          EMERGENCY_STATUS.REJECTED
        ]
      },
      'location.coordinates': { $exists: true }
    })
      .select('title emergencyType severity status address location peopleAffected createdAt')
      .limit(100),

    // Active relief centers with coordinates
    ReliefCenter.find({
      isActive: true,
      'location.coordinates': { $exists: true }
    })
      .select('name centerType address capacity currentOccupancy availableCapacity status contactPhone location')
      .limit(100),

    // Resources with coordinates
    Resource.find({
      'location.coordinates': { $exists: true }
    })
      .select('name category quantity availableQuantity minimumStockLevel unit condition location')
      .limit(100),

    // Active/busy field volunteers with coordinates
    VolunteerProfile.find({
      'location.coordinates': { $exists: true }
    })
      .populate('userId', 'name role')
      .select('skills availabilityStatus location userId')
      .limit(100)
  ]);

  return {
    emergencies: emergencies.map((e) => ({
      id: e._id,
      type: 'emergency',
      title: e.title,
      category: e.emergencyType,
      severity: e.severity,
      status: e.status,
      address: e.address,
      peopleAffected: e.peopleAffected,
      coordinates: e.location.coordinates,
      createdAt: e.createdAt
    })),
    reliefCenters: reliefCenters.map((rc) => ({
      id: rc._id,
      type: 'relief_center',
      name: rc.name,
      centerType: rc.centerType,
      address: rc.address,
      capacity: rc.capacity,
      currentOccupancy: rc.currentOccupancy,
      availableCapacity: rc.availableCapacity,
      status: rc.status,
      isFull: rc.status === RELIEF_CENTER_STATUS.FULL || rc.currentOccupancy >= rc.capacity,
      coordinates: rc.location.coordinates
    })),
    resources: resources.map((r) => ({
      id: r._id,
      type: 'resource',
      name: r.name,
      category: r.category,
      availableQuantity: r.availableQuantity,
      quantity: r.quantity,
      unit: r.unit,
      isLowStock: r.availableQuantity <= r.minimumStockLevel,
      coordinates: r.location.coordinates
    })),
    volunteers: volunteers.map((v) => ({
      id: v._id,
      type: 'volunteer',
      name: v.userId?.name || 'Field Responder',
      skills: v.skills.map((s) => s.name),
      availabilityStatus: v.availabilityStatus,
      coordinates: v.location.coordinates
    }))
  };
};

module.exports = {
  getDashboardSummary,
  getEmergencyAnalytics,
  getReliefRequestAnalytics,
  getVolunteerAnalytics,
  getResourceAnalytics,
  getReliefCenterAnalytics,
  getActivityTimeline,
  getMapEntities
};
