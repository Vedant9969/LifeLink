require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('./src/app');
const { 
  ROLES, 
  EMERGENCY_STATUS, 
  EMERGENCY_SEVERITY, 
  EMERGENCY_TYPE,
  RELIEF_REQUEST_STATUS,
  RELIEF_PRIORITY,
  ASSISTANCE_TYPE,
  VOLUNTEER_AVAILABILITY_STATUS,
  INVENTORY_OPERATION,
  RELIEF_CENTER_STATUS
} = require('./src/constants');
const emergencyService = require('./src/modules/emergency/emergency.service');
const reliefRequestService = require('./src/modules/relief/reliefRequest.service');
const volunteerService = require('./src/modules/volunteer/volunteer.service');
const resourceService = require('./src/modules/resource/resource.service');
const reliefCenterService = require('./src/modules/reliefCenter/reliefCenter.service');
const VolunteerProfile = require('./src/modules/volunteer/volunteer.model');

// Helper to make HTTP requests against test server
const makeRequest = (serverPort, { method, path, headers = {}, body = null }) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: serverPort,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let rawData = '';
      res.on('data', (chunk) => { rawData += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(rawData);
          resolve({ statusCode: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ statusCode: res.statusCode, body: rawData });
        }
      });
    });

    req.on('error', (err) => reject(err));

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

const runAnalyticsTests = async () => {
  console.log('======================================================');
  console.log(' Starting LifeLink Module 8 (M8) Verification Suite');
  console.log(' Admin Dashboard & Command Center Analytics');
  console.log('======================================================\n');

  let mongod = null;
  let server = null;
  const TEST_PORT = 5008;
  let testCount = 0;
  let passCount = 0;

  const assert = (condition, testName, details = '') => {
    testCount++;
    if (condition) {
      passCount++;
      console.log(`✓ [PASS ${testCount}] ${testName}`);
    } else {
      console.error(`✗ [FAIL ${testCount}] ${testName} - ${details}`);
    }
  };

  try {
    console.log('[Setup] Starting In-Memory MongoDB instance...');
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();

    await mongoose.connect(uri);
    console.log('[Setup] In-Memory MongoDB connected successfully.');

    await new Promise((resolve) => {
      server = app.listen(TEST_PORT, () => {
        console.log(`[Setup] Express test server listening on port ${TEST_PORT}.\n`);
        resolve();
      });
    });

    // -------------------------------------------------------------
    // Setup Test Users Across Roles
    // -------------------------------------------------------------
    const adminRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      headers: { 'x-admin-key': process.env.ADMIN_PROVISION_KEY },
      body: {
        name: 'Chief Commander',
        email: 'admin.m8@lifelink.org',
        password: 'Password123!',
        role: 'admin',
        phone: '+15558880001'
      }
    });
    const adminToken = adminRes.body.data.token;
    const adminId = adminRes.body.data.user._id;

    const ngoRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Oxfam Coordinator',
        email: 'ngo.m8@lifelink.org',
        password: 'Password123!',
        role: 'ngo',
        phone: '+15558880002',
        organization: 'Oxfam'
      }
    });
    const ngoToken = ngoRes.body.data.token;

    const hospitalRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'City Trauma Center',
        email: 'hospital.m8@lifelink.org',
        password: 'Password123!',
        role: 'hospital',
        phone: '+15558880003',
        organization: 'City General Hospital'
      }
    });
    const hospitalToken = hospitalRes.body.data.token;

    const volRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Paramedic Volunteer',
        email: 'vol.m8@lifelink.org',
        password: 'Password123!',
        role: 'volunteer',
        phone: '+15558880004'
      }
    });
    const volToken = volRes.body.data.token;
    const volId = volRes.body.data.user._id;

    const victimRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Civilian Evacuee',
        email: 'victim.m8@lifelink.org',
        password: 'Password123!',
        role: 'victim',
        phone: '+15558880005'
      }
    });
    const victimToken = victimRes.body.data.token;
    const victimId = victimRes.body.data.user._id;

    // =============================================================
    // TEST 1: Unauthenticated request to /dashboard returns 401
    // =============================================================
    const unauthRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/dashboard'
    });
    assert(unauthRes.statusCode === 401, 'GET /api/v1/analytics/dashboard requires authentication (HTTP 401)');

    // =============================================================
    // TEST 2: Victim role is blocked with 403 Forbidden
    // =============================================================
    const victimAccessRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/dashboard',
      headers: { Authorization: `Bearer ${victimToken}` }
    });
    assert(
      victimAccessRes.statusCode === 403 && victimAccessRes.body.error?.code === 'FORBIDDEN_ROLE',
      'Victim user cannot access admin dashboard (HTTP 403 FORBIDDEN_ROLE)'
    );

    // =============================================================
    // TEST 3: Admin role receives 200 OK with complete KPI structure
    // =============================================================
    const adminDashboardRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/dashboard',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const dbData = adminDashboardRes.body.data;
    assert(
      adminDashboardRes.statusCode === 200 &&
      dbData.emergencies &&
      dbData.reliefRequests &&
      dbData.volunteers &&
      dbData.resources &&
      dbData.reliefCenters,
      'Admin user retrieves full command center dashboard summary (HTTP 200)'
    );

    // =============================================================
    // TEST 4: NGO role has operational access to /dashboard
    // =============================================================
    const ngoDashboardRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/dashboard',
      headers: { Authorization: `Bearer ${ngoToken}` }
    });
    assert(ngoDashboardRes.statusCode === 200, 'NGO coordinator role has access to operational dashboard (HTTP 200)');

    // =============================================================
    // TEST 5: Hospital role has operational access to /dashboard
    // =============================================================
    const hospitalDashboardRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/dashboard',
      headers: { Authorization: `Bearer ${hospitalToken}` }
    });
    assert(hospitalDashboardRes.statusCode === 200, 'Hospital role has access to operational dashboard (HTTP 200)');

    // =============================================================
    // TEST 6: Empty database edge case returns zeros cleanly
    // =============================================================
    assert(
      dbData.emergencies.total === 0 &&
      dbData.emergencies.active === 0 &&
      dbData.reliefRequests.total === 0 &&
      dbData.volunteers.total === 0 &&
      dbData.resources.totalResources === 0 &&
      dbData.reliefCenters.totalCenters === 0,
      'Empty database computes 0 for all KPIs without throwing errors'
    );

    // =============================================================
    // TEST 7: Emergency creation updates emergencies KPIs
    // =============================================================
    const em1 = await emergencyService.createEmergency(
      { _id: victimId, phone: '+15558880005' },
      {
        title: 'Building Structural Collapse',
        description: 'Multi-story building collapsed in sector 9.',
        emergencyType: EMERGENCY_TYPE.TRAPPED,
        severity: EMERGENCY_SEVERITY.CRITICAL,
        address: 'Sector 9 Industrial Zone',
        peopleAffected: 12,
        location: { coordinates: [72.8777, 19.0760] }
      }
    );

    const em2 = await emergencyService.createEmergency(
      { _id: victimId, phone: '+15558880005' },
      {
        title: 'Casualty Trauma in Sector 3',
        description: 'Road accident casualties requiring immediate ambulance.',
        emergencyType: EMERGENCY_TYPE.MEDICAL,
        severity: EMERGENCY_SEVERITY.HIGH,
        address: 'Sector 3 Highway Junction',
        peopleAffected: 4,
        location: { coordinates: [72.8800, 19.0800] }
      }
    );

    const dashboardAfterEm = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/dashboard',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const emKpis = dashboardAfterEm.body.data.emergencies;
    assert(
      emKpis.total === 2 &&
      emKpis.active === 2 &&
      emKpis.critical === 1 &&
      emKpis.high === 1,
      'Emergency creation increments total, active, critical, and high KPI metrics'
    );

    // =============================================================
    // TEST 8: GET /api/v1/analytics/emergencies returns status distribution
    // =============================================================
    const emAnalyticsRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/emergencies',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const emStats = emAnalyticsRes.body.data;
    assert(
      emAnalyticsRes.statusCode === 200 &&
      emStats.statusDistribution[EMERGENCY_STATUS.REPORTED] === 2 &&
      emStats.statusDistribution[EMERGENCY_STATUS.RESOLVED] === 0,
      'GET /api/v1/analytics/emergencies returns accurate status distribution map'
    );

    // =============================================================
    // TEST 9: GET /api/v1/analytics/emergencies returns severity distribution
    // =============================================================
    assert(
      emStats.severityDistribution[EMERGENCY_SEVERITY.CRITICAL] === 1 &&
      emStats.severityDistribution[EMERGENCY_SEVERITY.HIGH] === 1 &&
      emStats.severityDistribution[EMERGENCY_SEVERITY.LOW] === 0,
      'GET /api/v1/analytics/emergencies returns accurate severity distribution'
    );

    // =============================================================
    // TEST 10: GET /api/v1/analytics/emergencies returns type distribution
    // =============================================================
    assert(
      emStats.typeDistribution[EMERGENCY_TYPE.TRAPPED] === 1 &&
      emStats.typeDistribution[EMERGENCY_TYPE.MEDICAL] === 1 &&
      emStats.typeDistribution[EMERGENCY_TYPE.FOOD_WATER] === 0,
      'GET /api/v1/analytics/emergencies returns accurate type distribution'
    );

    // =============================================================
    // TEST 11: Emergency analytics date range filtering works
    // =============================================================
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const filteredEm = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/analytics/emergencies?from=${yesterday}&to=${tomorrow}`,
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      filteredEm.statusCode === 200 && filteredEm.body.data.summary.total === 2,
      'Emergency analytics filters properly within valid date window'
    );

    // =============================================================
    // TEST 12: Invalid date format returns 400
    // =============================================================
    const invalidDateRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/emergencies?from=not-a-date',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      invalidDateRes.statusCode === 400 && invalidDateRes.body.error?.code === 'INVALID_DATE_FORMAT',
      'GET /api/v1/analytics/emergencies rejects malformed date string with HTTP 400'
    );

    // =============================================================
    // TEST 13: Inverted date range (from > to) returns 400
    // =============================================================
    const invertedDateRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/analytics/emergencies?from=${tomorrow}&to=${yesterday}`,
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      invertedDateRes.statusCode === 400 && invertedDateRes.body.error?.code === 'INVALID_DATE_RANGE',
      'GET /api/v1/analytics/emergencies rejects inverted date bounds (from > to) with HTTP 400'
    );

    // =============================================================
    // TEST 14: Relief request creation updates relief request KPIs
    // =============================================================
    // Verify emergency 1 first
    await emergencyService.updateEmergencyStatus(em1._id, { _id: adminId, role: ROLES.ADMIN, name: 'Admin' }, {
      status: EMERGENCY_STATUS.VERIFIED
    });

    const reliefReq1 = await reliefRequestService.createReliefRequest(
      { _id: adminId, role: ROLES.ADMIN },
      {
        emergencyId: em1._id,
        title: 'Heavy Search & Rescue Extraction Crew',
        description: 'Excavation gear needed to free trapped citizens.',
        priority: RELIEF_PRIORITY.P1_URGENT,
        assistanceType: ASSISTANCE_TYPE.RESCUE
      }
    );

    const reliefAnalyticsRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/relief-requests',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const rrStats = reliefAnalyticsRes.body.data;
    assert(
      reliefAnalyticsRes.statusCode === 200 &&
      rrStats.summary.total === 1 &&
      rrStats.summary.pending === 1,
      'Relief request creation updates relief request summary and pending counters'
    );

    // =============================================================
    // TEST 15: Relief request assistance type distribution
    // =============================================================
    assert(
      rrStats.assistanceTypeDistribution[ASSISTANCE_TYPE.RESCUE] === 1 &&
      rrStats.assistanceTypeDistribution[ASSISTANCE_TYPE.FOOD] === 0,
      'Relief request analytics returns accurate assistance type distribution'
    );

    // =============================================================
    // TEST 16: Relief request priority distribution
    // =============================================================
    assert(
      rrStats.priorityDistribution[RELIEF_PRIORITY.P1_URGENT] === 1 &&
      rrStats.priorityDistribution[RELIEF_PRIORITY.P3_NORMAL] === 0,
      'Relief request analytics returns accurate priority distribution'
    );

    // =============================================================
    // TEST 17: Volunteer profile creation updates volunteer analytics
    // =============================================================
    await VolunteerProfile.create({
      userId: volId,
      skills: [
        { name: 'Trauma Paramedic', category: 'medical', proficiency: 'expert' },
        { name: 'Rescue Swimming', category: 'rescue', proficiency: 'intermediate' }
      ],
      isAvailable: true,
      availabilityStatus: VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE,
      location: { type: 'Point', coordinates: [72.8777, 19.0760] }
    });

    const volAnalyticsRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/volunteers',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const volStats = volAnalyticsRes.body.data;
    assert(
      volAnalyticsRes.statusCode === 200 &&
      volStats.summary.total === 1 &&
      volStats.summary.available === 1 &&
      volStats.skillsDistribution['medical'] === 1 &&
      volStats.skillsDistribution['rescue'] === 1,
      'Volunteer creation updates volunteer summary, availability, and skills distribution'
    );

    // =============================================================
    // TEST 18: Volunteer availability toggle reflects in distribution
    // =============================================================
    await volunteerService.updateAvailability(
      { _id: volId, role: ROLES.VOLUNTEER },
      { availabilityStatus: VOLUNTEER_AVAILABILITY_STATUS.BUSY, isAvailable: false }
    );

    const volAfterToggle = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/volunteers',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      volAfterToggle.body.data.summary.available === 0 &&
      volAfterToggle.body.data.summary.busy === 1,
      'Volunteer status transition (available -> busy) immediately reflects in analytics'
    );

    // =============================================================
    // TEST 19: Resource inventory creation updates resource analytics
    // =============================================================
    const res1 = await resourceService.createResource(
      { _id: adminId, role: ROLES.ADMIN },
      {
        name: 'Antibiotic Trauma Kits',
        category: 'medicine',
        quantity: 200,
        unit: 'kits',
        minimumStockLevel: 50,
        location: { coordinates: [72.8777, 19.0760] }
      }
    );

    const resAnalyticsRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/resources',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const resStats = resAnalyticsRes.body.data;
    assert(
      resAnalyticsRes.statusCode === 200 &&
      resStats.summary.totalResources === 1 &&
      resStats.summary.totalStock === 200 &&
      resStats.summary.totalAvailable === 200 &&
      resStats.summary.lowStockCount === 0,
      'Resource creation updates resource summary and category distribution'
    );

    // =============================================================
    // TEST 20: Low stock resource triggers lowStockCount and appears in lowStockItems
    // =============================================================
    await resourceService.updateStock(
      res1._id,
      { _id: adminId, role: ROLES.ADMIN },
      {
        operation: 'stock_distributed',
        quantity: 170, // 200 - 170 = 30 (below minimum 50)
        notes: 'Dispatched to sector 9 trauma site'
      }
    );

    const resLowStockRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/resources',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const lowStockStats = resLowStockRes.body.data;
    assert(
      lowStockStats.summary.lowStockCount === 1 &&
      lowStockStats.lowStockItems.length === 1 &&
      lowStockStats.lowStockItems[0].availableQuantity === 30,
      'Stock depletion below minimum threshold updates lowStockCount and lists item in lowStockItems'
    );

    // =============================================================
    // TEST 21: Relief center creation updates relief center analytics
    // =============================================================
    const rc1 = await reliefCenterService.createReliefCenter(
      { _id: adminId, role: ROLES.ADMIN },
      {
        name: 'Metropolitan Stadium Evacuation Base',
        centerType: 'shelter',
        address: 'Downtown Stadium Complex',
        capacity: 500,
        currentOccupancy: 200,
        location: { coordinates: [72.8777, 19.0760] }
      }
    );

    const rcAnalyticsRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/relief-centers',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const rcStats = rcAnalyticsRes.body.data;
    assert(
      rcAnalyticsRes.statusCode === 200 &&
      rcStats.summary.totalCenters === 1 &&
      rcStats.summary.totalCapacity === 500 &&
      rcStats.summary.totalOccupancy === 200 &&
      rcStats.summary.availableCapacity === 300 &&
      rcStats.summary.overallOccupancyRate === 40 &&
      rcStats.summary.fullCenters === 0,
      'Relief center creation updates capacity, occupancy, and occupancy rate metrics'
    );

    // =============================================================
    // TEST 22: Relief center reaching full occupancy updates capacityAlerts
    // =============================================================
    await reliefCenterService.updateCapacity(
      rc1._id,
      { _id: adminId, role: ROLES.ADMIN },
      { currentOccupancy: 500 }
    );

    const rcFullRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/relief-centers',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const fullStats = rcFullRes.body.data;
    assert(
      fullStats.summary.fullCenters === 1 &&
      fullStats.summary.overallOccupancyRate === 100 &&
      fullStats.capacityAlerts.length === 1 &&
      fullStats.capacityAlerts[0].name === 'Metropolitan Stadium Evacuation Base',
      'Shelter reaching 100% capacity increments fullCenters and lists center in capacityAlerts'
    );

    // =============================================================
    // TEST 23: GET /api/v1/analytics/activity returns chronological timeline
    // =============================================================
    const activityRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/activity',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const actData = activityRes.body.data;
    assert(
      activityRes.statusCode === 200 &&
      Array.isArray(actData.activities) &&
      actData.activities.length > 0 &&
      new Date(actData.activities[0].timestamp) >= new Date(actData.activities[actData.activities.length - 1].timestamp),
      'GET /api/v1/analytics/activity returns unified multi-domain activities ordered chronologically descending'
    );

    // =============================================================
    // TEST 24: Activity timeline supports pagination
    // =============================================================
    const paginatedActRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/activity?limit=2&page=1',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      paginatedActRes.statusCode === 200 &&
      paginatedActRes.body.data.activities.length <= 2 &&
      paginatedActRes.body.data.meta.limit === 2 &&
      paginatedActRes.body.data.meta.page === 1,
      'Activity timeline correctly limits and paginates results'
    );

    // =============================================================
    // TEST 25: Activity timeline rejects invalid pagination with 400
    // =============================================================
    const badPaginationRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/activity?page=0',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      badPaginationRes.statusCode === 400 && badPaginationRes.body.error?.code === 'INVALID_PAGINATION',
      'Activity timeline rejects negative or zero page values with HTTP 400'
    );

    // =============================================================
    // TEST 26: Map entities endpoint returns bundled geospatial data
    // =============================================================
    const mapEntitiesRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/map-entities',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const mapData = mapEntitiesRes.body.data;
    assert(
      mapEntitiesRes.statusCode === 200 &&
      Array.isArray(mapData.emergencies) &&
      mapData.emergencies.length > 0 &&
      Array.isArray(mapData.reliefCenters) &&
      mapData.reliefCenters.length > 0 &&
      Array.isArray(mapData.resources) &&
      mapData.resources.length > 0 &&
      Array.isArray(mapData.volunteers) &&
      mapData.volunteers.length > 0,
      'GET /api/v1/analytics/map-entities bundles active emergencies, shelters, resources, and responders'
    );

  } catch (error) {
    console.error('Fatal test error:', error);
  } finally {
    if (server) {
      await new Promise((res) => server.close(res));
      console.log('[Teardown] Express test server stopped.');
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log('[Teardown] Mongoose disconnected.');
    }
    if (mongod) {
      await mongod.stop();
      console.log('[Teardown] In-Memory MongoDB stopped.');
    }

    console.log('\n======================================================');
    console.log(` Test Summary: ${passCount}/${testCount} Tests Passed`);
    console.log('======================================================');

    if (passCount === testCount && testCount >= 20) {
      console.log('ALL M8 BACKEND TESTS PASSED SUCCESSFULLY!\n');
      process.exit(0);
    } else {
      console.error('SOME M8 TESTS FAILED!\n');
      process.exit(1);
    }
  }
};

runAnalyticsTests();
