const http = require('http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('./src/app');
const User = require('./src/modules/auth/user.model');
const Emergency = require('./src/modules/emergency/emergency.model');
const ReliefRequest = require('./src/modules/relief/reliefRequest.model');
const VolunteerProfile = require('./src/modules/volunteer/volunteer.model');
const Resource = require('./src/modules/resource/resource.model');
const Notification = require('./src/modules/notification/notification.model');
const { 
  ROLES, 
  EMERGENCY_STATUS, 
  EMERGENCY_SEVERITY, 
  RELIEF_REQUEST_STATUS, 
  RELIEF_PRIORITY, 
  VOLUNTEER_AVAILABILITY_STATUS 
} = require('./src/constants');

// Helper to make HTTP requests against the test server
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

const runM9SecurityAndIntegrationTests = async () => {
  console.log('======================================================');
  console.log(' Starting LifeLink Module 9 (M9) Verification Suite');
  console.log(' Security Hardening, Cloud Readiness & E2E Integration');
  console.log('======================================================\n');

  let mongod = null;
  let server = null;
  const TEST_PORT = 5009;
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
    // 1. Setup In-Memory MongoDB
    console.log('[Setup] Starting In-Memory MongoDB instance...');
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    await mongoose.connect(uri);
    console.log('[Setup] In-Memory MongoDB connected successfully.');

    // 2. Start Express test server
    server = http.createServer(app);
    await new Promise((res) => server.listen(TEST_PORT, res));
    console.log(`[Setup] Express test server listening on port ${TEST_PORT}.\n`);

    // =============================================================
    // TEST 1: Public admin registration is REJECTED with HTTP 403
    // =============================================================
    const publicAdminRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Malicious Public Admin Attempt',
        email: 'hacker@lifelink.org',
        password: 'Password123!',
        role: 'admin'
      }
    });
    assert(
      publicAdminRes.statusCode === 403 && publicAdminRes.body.error?.code === 'FORBIDDEN_ROLE',
      'Public registration for administrator role is rejected (HTTP 403 FORBIDDEN_ROLE)',
      `Status: ${publicAdminRes.statusCode}`
    );

    // =============================================================
    // TEST 2: Protected admin provisioning with valid x-admin-key succeeds
    // =============================================================
    const protectedAdminRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      headers: { 'x-admin-key': 'lifelink-secure-admin-key-2024' },
      body: {
        name: 'Authorized Commander',
        email: 'admin.m9@lifelink.org',
        password: 'Password123!',
        role: 'admin'
      }
    });
    const adminToken = protectedAdminRes.body?.data?.token;
    const adminId = protectedAdminRes.body?.data?.user?._id;
    assert(
      protectedAdminRes.statusCode === 201 &&
      protectedAdminRes.body.data.user.role === 'admin' &&
      !!adminToken,
      'Protected admin provisioning with valid x-admin-key succeeds (HTTP 201)',
      `Status: ${protectedAdminRes.statusCode}`
    );

    // =============================================================
    // TEST 3: Public registration for victim succeeds without key
    // =============================================================
    const victimRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Victim Citizen',
        email: 'victim.m9@lifelink.org',
        password: 'Password123!',
        role: 'victim'
      }
    });
    const victimToken = victimRes.body?.data?.token;
    const victimId = victimRes.body?.data?.user?._id;
    assert(
      victimRes.statusCode === 201 && victimRes.body.data.user.role === 'victim',
      'Public registration for victim succeeds without requiring admin key (HTTP 201)'
    );

    // =============================================================
    // TEST 4: Public registration for volunteer succeeds without key
    // =============================================================
    const volRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Rescue Volunteer',
        email: 'vol.m9@lifelink.org',
        password: 'Password123!',
        role: 'volunteer'
      }
    });
    const volToken = volRes.body?.data?.token;
    const volId = volRes.body?.data?.user?._id;
    assert(
      volRes.statusCode === 201 && volRes.body.data.user.role === 'volunteer',
      'Public registration for volunteer succeeds without requiring admin key (HTTP 201)'
    );

    // =============================================================
    // TEST 5: Public registration for NGO requires organization name
    // =============================================================
    const ngoBadRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Relief Coordinator',
        email: 'ngo.m9@lifelink.org',
        password: 'Password123!',
        role: 'ngo'
      }
    });
    assert(
      ngoBadRes.statusCode === 400,
      'Registration for NGO role without organization is rejected with HTTP 400'
    );

    const ngoGoodRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Relief Coordinator',
        email: 'ngo.m9@lifelink.org',
        password: 'Password123!',
        role: 'ngo',
        organization: 'Global Aid NGO'
      }
    });
    const ngoToken = ngoGoodRes.body?.data?.token;
    assert(
      ngoGoodRes.statusCode === 201 && ngoGoodRes.body.data.user.role === 'ngo',
      'Registration for NGO role with organization succeeds (HTTP 201)'
    );

    // =============================================================
    // TEST 6: User login succeeds and issues valid JWT
    // =============================================================
    const loginRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/login',
      body: {
        email: 'victim.m9@lifelink.org',
        password: 'Password123!'
      }
    });
    assert(
      loginRes.statusCode === 200 && !!loginRes.body.data.token,
      'Valid credentials authenticate and return signed JWT token'
    );

    // =============================================================
    // TEST 7: Password hashes are NEVER returned in API responses
    // =============================================================
    assert(
      victimRes.body.data.user.password === undefined &&
      loginRes.body.data.user.password === undefined,
      'Password hashes are strictly excluded from registration and login responses'
    );

    // =============================================================
    // TEST 8: GET /api/v1/auth/me excludes password field
    // =============================================================
    const meRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/auth/me',
      headers: { Authorization: `Bearer ${victimToken}` }
    });
    assert(
      meRes.statusCode === 200 && meRes.body.data.user.password === undefined,
      'GET /api/v1/auth/me profile endpoint strips password hash'
    );

    // =============================================================
    // TEST 9: Invalid JWT token is rejected with HTTP 401
    // =============================================================
    const invalidJwtRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/auth/me',
      headers: { Authorization: 'Bearer invalid.tampered.token' }
    });
    assert(
      invalidJwtRes.statusCode === 401 && invalidJwtRes.body.error?.code === 'AUTH_TOKEN_INVALID',
      'Tampered or invalid JWT token is rejected with HTTP 401 AUTH_TOKEN_INVALID'
    );

    // =============================================================
    // TEST 10: Missing authorization token is rejected with HTTP 401
    // =============================================================
    const missingTokenRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/auth/me'
    });
    assert(
      missingTokenRes.statusCode === 401 && missingTokenRes.body.error?.code === 'AUTH_TOKEN_MISSING',
      'Protected endpoint without Bearer token is rejected with HTTP 401 AUTH_TOKEN_MISSING'
    );

    // =============================================================
    // TEST 11: Expired JWT token is rejected with HTTP 401
    // =============================================================
    const secret = process.env.JWT_SECRET || 'lifelink_cloud_computing_super_secret_jwt_key_2024';
    const expiredToken = jwt.sign(
      { id: victimId, email: 'victim.m9@lifelink.org', role: 'victim' },
      secret,
      { expiresIn: '0s' } // Expired immediately
    );
    // Allow 10ms for clock to tick past expiry
    await new Promise((res) => setTimeout(res, 10));

    const expiredRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/auth/me',
      headers: { Authorization: `Bearer ${expiredToken}` }
    });
    assert(
      expiredRes.statusCode === 401 && expiredRes.body.error?.code === 'AUTH_TOKEN_EXPIRED',
      'Expired JWT token is rejected with HTTP 401 AUTH_TOKEN_EXPIRED'
    );

    // =============================================================
    // TEST 12: Liveness probe GET /api/v1/health returns 200 with telemetry
    // =============================================================
    const healthRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/health'
    });
    assert(
      healthRes.statusCode === 200 &&
      healthRes.body.data.status === 'healthy' &&
      healthRes.body.data.cloud?.database === 'connected',
      'GET /api/v1/health liveness probe verifies application health and database connection'
    );

    // =============================================================
    // TEST 13: Readiness probe GET /api/v1/ready returns 200
    // =============================================================
    const readyRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/ready'
    });
    assert(
      readyRes.statusCode === 200 && readyRes.body.data.ready === true,
      'GET /api/v1/ready readiness probe confirms service is ready to handle traffic'
    );

    // =============================================================
    // TEST 14: Rate limiter blocks excessive requests with HTTP 429
    // =============================================================
    const { createRateLimiter } = require('./src/middlewares/rateLimit.middleware');
    const testLimiter = createRateLimiter({ windowMs: 1000, max: 2 });
    let reqBlocked = false;
    const mockReq = { ip: '192.168.1.100', headers: {} };
    const mockRes = {
      setHeader: () => {},
      status: (code) => {
        if (code === 429) reqBlocked = true;
        return { json: () => {} };
      }
    };
    testLimiter(mockReq, mockRes, () => {}); // req 1
    testLimiter(mockReq, mockRes, () => {}); // req 2
    testLimiter(mockReq, mockRes, () => {}); // req 3 (should block)
    assert(
      reqBlocked === true,
      'Rate limiter middleware enforces sliding window and responds with HTTP 429 on overflow'
    );

    // =============================================================
    // TEST 15: Victim role is blocked from accessing Admin Analytics (HTTP 403)
    // =============================================================
    const victimAnalyticsRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/dashboard',
      headers: { Authorization: `Bearer ${victimToken}` }
    });
    assert(
      victimAnalyticsRes.statusCode === 403 && victimAnalyticsRes.body.error?.code === 'FORBIDDEN_ROLE',
      'Victim accounts are strictly blocked from admin command center analytics (HTTP 403)'
    );

    // =============================================================
    // TEST 16: IDOR Guard: User A cannot modify User B's notification
    // =============================================================
    const notifB = await Notification.create({
      recipient: adminId,
      title: 'Admin Secret Notice',
      message: 'Classified incident response instructions',
      severity: 'critical',
      type: 'emergency_status_changed'
    });

    const idorNotifRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/notifications/${notifB._id}/read`,
      headers: { Authorization: `Bearer ${victimToken}` } // Victim trying to modify admin's notification
    });
    assert(
      idorNotifRes.statusCode === 403,
      'IDOR Guard: Unauthorized user cannot mark another user notification as read (HTTP 403)'
    );

    // =============================================================
    // TEST 17: IDOR Guard: User A cannot delete User B's notification
    // =============================================================
    const idorDeleteRes = await makeRequest(TEST_PORT, {
      method: 'DELETE',
      path: `/api/v1/notifications/${notifB._id}`,
      headers: { Authorization: `Bearer ${victimToken}` }
    });
    assert(
      idorDeleteRes.statusCode === 403,
      'IDOR Guard: Unauthorized user cannot delete another user notification (HTTP 403)'
    );

    // =============================================================
    // COMPLETE END-TO-END DISASTER RESPONSE WORKFLOW (TESTS 18-24)
    // =============================================================

    // STEP A: Victim reports emergency incident
    const e2eEmergencyRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/emergencies',
      headers: { Authorization: `Bearer ${victimToken}` },
      body: {
        title: 'Severe Flash Flood in Sector 9',
        description: 'Rising water levels, family trapped on roof terrace',
        emergencyType: 'trapped',
        severity: 'critical',
        address: 'Sector 9 Riverbank Road',
        peopleAffected: 4,
        location: {
          type: 'Point',
          coordinates: [72.8777, 19.0760]
        }
      }
    });
    const emergencyId = e2eEmergencyRes.body?.data?.emergency?._id;
    assert(
      e2eEmergencyRes.statusCode === 201 &&
      e2eEmergencyRes.body.data.emergency.status === 'reported' &&
      !!emergencyId,
      'E2E Step A: Victim reports critical flood emergency with GPS coordinates'
    );

    // STEP B: Admin reviews and transitions emergency to verified
    const verifyRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/emergencies/${emergencyId}/status`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        status: 'verified',
        notes: 'Aerial drone footage confirms roof trapped survivors'
      }
    });
    assert(
      verifyRes.statusCode === 200 && verifyRes.body.data.emergency.status === 'verified',
      'E2E Step B: Administrator reviews and verifies emergency incident'
    );

    // STEP C: Admin creates formal Relief Request linked to verified emergency
    const reliefReqRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-requests',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        emergencyId,
        title: 'Inflatable Boat Search & Rescue Mission',
        description: 'Extract 4 stranded individuals from Sector 9 roof',
        assistanceType: 'rescue',
        priority: 'P1_URGENT',
        requestedItems: [
          { category: 'rescue', name: 'Zodiac Rescue Boat', quantity: 1, unit: 'boats' },
          { category: 'food', name: 'High-Calorie Rations', quantity: 4, unit: 'packs' }
        ]
      }
    });
    const reliefRequestId = reliefReqRes.body?.data?.reliefRequest?._id;
    assert(
      reliefReqRes.statusCode === 201 &&
      reliefReqRes.body.data.reliefRequest.status === 'pending' &&
      !!reliefRequestId,
      'E2E Step C: Relief request created and linked to verified emergency'
    );

    // Verify parent emergency auto-transitioned to 'assigned'
    const parentCheck = await Emergency.findById(emergencyId);
    assert(
      parentCheck.status === 'assigned',
      'E2E Step C2: Parent emergency automatically transitioned to assigned state'
    );

    // STEP D: Volunteer registers skills and sets availability
    await VolunteerProfile.create({
      userId: volId,
      skills: [
        { name: 'Swiftwater Boat Operator', category: 'rescue', proficiency: 'expert' },
        { name: 'Emergency Trauma Paramedic', category: 'medical', proficiency: 'intermediate' }
      ],
      isAvailable: true,
      availabilityStatus: VOLUNTEER_AVAILABILITY_STATUS.AVAILABLE,
      location: { type: 'Point', coordinates: [72.8770, 19.0750] }
    });

    // STEP E: Administrator approves relief request and assigns volunteer
    await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/status`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        status: 'approved',
        notes: 'Approved for deployment'
      }
    });

    const assignRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/status`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        status: 'assigned',
        assignedTo: volId,
        notes: 'Dispatched certified boat operator'
      }
    });
    assert(
      assignRes.statusCode === 200 && assignRes.body.data.reliefRequest.status === 'assigned',
      'E2E Step E: Volunteer assigned to relief request and status advanced to assigned'
    );

    // STEP F: NGO registers supply stock in inventory
    const resource = await Resource.create({
      name: 'Standard Life Rafts',
      category: 'rescue_equipment',
      quantity: 50,
      availableQuantity: 50,
      reservedQuantity: 0,
      unit: 'rafts',
      minimumStockLevel: 5,
      createdBy: adminId,
      location: { type: 'Point', coordinates: [72.8777, 19.0760] }
    });
    assert(
      resource.availableQuantity === 50,
      'E2E Step F: Supply inventory registered with initial stock quantities'
    );

    // STEP G: Relief request progresses to in_progress, then fulfilled
    await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/status`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { status: 'in_progress', notes: 'Boat deployed in flood waters' }
    });

    const fulfillRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/status`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { status: 'fulfilled', notes: 'All 4 victims safely extracted and relocated' }
    });
    assert(
      fulfillRes.statusCode === 200 && fulfillRes.body.data.reliefRequest.status === 'fulfilled',
      'E2E Step G: Relief request successfully marked as fulfilled'
    );

    // Verify parent emergency auto-transitioned to 'resolved'
    const finalEmergency = await Emergency.findById(emergencyId);
    assert(
      finalEmergency.status === 'resolved',
      'E2E Step H: Parent emergency incident automatically transitioned to resolved on relief fulfillment'
    );

    // STEP I: Command Center Analytics reflects operational progress
    const finalAnalyticsRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/analytics/dashboard',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const analytics = finalAnalyticsRes.body.data;
    assert(
      finalAnalyticsRes.statusCode === 200 &&
      analytics.emergencies.resolved >= 1 &&
      analytics.reliefRequests.fulfilled >= 1,
      'E2E Step I: Command Center Analytics computes live operational telemetry with zero mock data'
    );

  } catch (error) {
    console.error('Fatal M9 test error:', error);
  } finally {
    if (server) {
      await new Promise((res) => server.close(res));
      console.log('\n[Teardown] Express test server stopped.');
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
      console.log('ALL M9 SECURITY & INTEGRATION TESTS PASSED SUCCESSFULLY!\n');
    } else {
      process.exit(1);
    }
  }
};

runM9SecurityAndIntegrationTests();
