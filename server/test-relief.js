require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('./src/app');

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

const runReliefTests = async () => {
  console.log('======================================================');
  console.log(' Starting LifeLink Module 4 (M4) Verification Suite');
  console.log('======================================================\n');

  let mongod = null;
  let server = null;
  const TEST_PORT = 5004;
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
    // 1. Start In-Memory MongoDB
    console.log('[Setup] Starting In-Memory MongoDB instance...');
    mongod = await MongoMemoryServer.create();
    const mongoUri = mongod.getUri();
    await mongoose.connect(mongoUri);
    console.log('[Setup] In-Memory MongoDB connected successfully.\n');

    // 2. Start HTTP Test Server
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`[Setup] Express test server listening on port ${TEST_PORT}.\n`);

    // Register Users: Victim 1, Victim 2, NGO, Admin, Volunteer
    const regVictim1 = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: { name: 'Victim One', email: 'victim1@lifelink.org', password: 'Password123!', role: 'victim' }
    });
    const victim1Token = regVictim1.body.data.token;

    const regVictim2 = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: { name: 'Victim Two', email: 'victim2@lifelink.org', password: 'Password123!', role: 'victim' }
    });
    const victim2Token = regVictim2.body.data.token;

    const regNgo = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: { name: 'Red Crescent Relief', email: 'coordinator@redcrescent.org', password: 'Password123!', role: 'ngo', organization: 'Red Crescent Corps' }
    });
    const ngoToken = regNgo.body.data.token;

    const regAdmin = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      headers: { 'x-admin-key': process.env.ADMIN_PROVISION_KEY },
      body: { name: 'Regional Commander', email: 'commander.m4@lifelink.org', password: 'Password123!', role: 'admin' }
    });
    const adminToken = regAdmin.body.data.token;

    const regVol = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: { name: 'Field Volunteer', email: 'volunteer.field@lifelink.org', password: 'Password123!', role: 'volunteer' }
    });
    const volunteerId = regVol.body.data.user._id;

    // Create Emergency 1 (Unverified first)
    const em1Res = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/emergencies',
      headers: { Authorization: `Bearer ${victim1Token}` },
      body: {
        title: 'Trapped in Flooded Basement',
        description: 'Water rising up to chest level',
        emergencyType: 'trapped',
        severity: 'critical',
        location: { coordinates: [-122.42, 37.78] },
        address: '101 Market St'
      }
    });
    const unverifiedEmergId = em1Res.body.data.emergency._id;

    // ==========================================
    // TEST 3: Cannot create request from unverified Emergency
    // ==========================================
    const unverifiedCreateRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-requests',
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        emergencyId: unverifiedEmergId,
        title: 'Premature Relief Dispatch',
        description: 'Attempting to dispatch for unverified emergency',
        assistanceType: 'rescue'
      }
    });

    assert(
      unverifiedCreateRes.statusCode === 400 &&
      unverifiedCreateRes.body.success === false &&
      unverifiedCreateRes.body.error.code === 'EMERGENCY_NOT_VERIFIED',
      'Test 3: Cannot Create Relief Request from Unverified Emergency (HTTP 400)',
      `Status: ${unverifiedCreateRes.statusCode}, Code: ${unverifiedCreateRes.body?.error?.code}`
    );

    // Verify the Emergency by Admin
    await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/emergencies/${unverifiedEmergId}/status`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        status: 'verified',
        priority: 'P1_URGENT',
        notes: 'Verified via aerial drone'
      }
    });

    // ==========================================
    // TEST 1: Authorized NGO creates ReliefRequest from verified Emergency
    // ==========================================
    const createReqRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-requests',
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        emergencyId: unverifiedEmergId,
        title: 'Emergency Inflatable Boat & Medical Evac',
        description: 'Dispatch high-clearance inflatable rescue boat and trauma bandages',
        assistanceType: 'rescue',
        requestedItems: [
          { name: 'Zodiac Rescue Boat', category: 'rescue', quantity: 1, unit: 'boat' },
          { name: 'Life Jackets', category: 'rescue', quantity: 6, unit: 'vests' },
          { name: 'Trauma First Aid Kit', category: 'medical', quantity: 2, unit: 'kits' }
        ],
        notes: 'Priority evacuation for elderly residents'
      }
    });

    const reliefRequestId = createReqRes.body?.data?.reliefRequest?._id;

    assert(
      createReqRes.statusCode === 201 &&
      createReqRes.body.success === true &&
      reliefRequestId &&
      createReqRes.body.data.reliefRequest.status === 'pending' &&
      createReqRes.body.data.reliefRequest.priority === 'P1_URGENT', // Inherited from Emergency!
      'Test 1: Authorized NGO Creates Relief Request from Verified Emergency (HTTP 201)',
      `Status: ${createReqRes.statusCode}`
    );

    // ==========================================
    // TEST 2: Cannot create request from nonexistent Emergency
    // ==========================================
    const fakeId = new mongoose.Types.ObjectId();
    const fakeCreateRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-requests',
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        emergencyId: fakeId.toString(),
        title: 'Ghost Emergency Request',
        description: 'Non-existent emergency ID',
        assistanceType: 'food'
      }
    });

    assert(
      fakeCreateRes.statusCode === 404 &&
      fakeCreateRes.body.success === false &&
      fakeCreateRes.body.error.code === 'EMERGENCY_NOT_FOUND',
      'Test 2: Cannot Create Request from Nonexistent Emergency (HTTP 404)',
      `Status: ${fakeCreateRes.statusCode}`
    );

    // ==========================================
    // TEST 4: Unauthenticated user cannot create request
    // ==========================================
    const unauthCreateRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-requests',
      body: {
        emergencyId: unverifiedEmergId,
        title: 'Unauthenticated Request',
        description: 'Should fail with 401',
        assistanceType: 'water'
      }
    });

    assert(
      unauthCreateRes.statusCode === 401 &&
      unauthCreateRes.body.success === false &&
      unauthCreateRes.body.error.code === 'AUTH_TOKEN_MISSING',
      'Test 4: Unauthenticated User Cannot Create Request (HTTP 401)',
      `Status: ${unauthCreateRes.statusCode}`
    );

    // ==========================================
    // TEST 5: Victim cannot access another user's private request
    // ==========================================
    const victim2AccessRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/relief-requests/${reliefRequestId}`,
      headers: { Authorization: `Bearer ${victim2Token}` }
    });

    assert(
      victim2AccessRes.statusCode === 403 &&
      victim2AccessRes.body.success === false &&
      victim2AccessRes.body.error.code === 'FORBIDDEN_ACCESS',
      'Test 5: Victim Cannot Access Another User\'s Private Relief Request (HTTP 403)',
      `Status: ${victim2AccessRes.statusCode}, Code: ${victim2AccessRes.body?.error?.code}`
    );

    // ==========================================
    // TEST 6: Required resource validation works
    // ==========================================
    const badItemRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-requests',
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        emergencyId: unverifiedEmergId,
        title: 'Bad Items Test',
        description: 'Testing invalid quantity in requested resource',
        assistanceType: 'food',
        requestedItems: [
          { name: 'MRE Rations', category: 'food', quantity: -5, unit: 'packs' } // invalid negative quantity
        ]
      }
    });

    assert(
      badItemRes.statusCode === 400 &&
      badItemRes.body.success === false &&
      badItemRes.body.error.code === 'VALIDATION_ERROR',
      'Test 6: Required Resource Validation Works (Quantity >= 1) (HTTP 400)',
      `Status: ${badItemRes.statusCode}`
    );

    // ==========================================
    // TEST 7: Invalid priority rejected
    // ==========================================
    const badPriRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-requests',
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        emergencyId: unverifiedEmergId,
        title: 'Bad Priority Test',
        description: 'Testing invalid priority',
        assistanceType: 'food',
        priority: 'P9_OMEGA'
      }
    });

    assert(
      badPriRes.statusCode === 400 &&
      badPriRes.body.success === false &&
      badPriRes.body.error.code === 'VALIDATION_ERROR',
      'Test 7: Invalid Priority Rejected (HTTP 400)',
      `Status: ${badPriRes.statusCode}`
    );

    // ==========================================
    // TEST 8: Invalid assistance type rejected
    // ==========================================
    const badTypeRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-requests',
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        emergencyId: unverifiedEmergId,
        title: 'Bad Assistance Type Test',
        description: 'Testing invalid assistance type',
        assistanceType: 'ammunition'
      }
    });

    assert(
      badTypeRes.statusCode === 400 &&
      badTypeRes.body.success === false &&
      badTypeRes.body.error.code === 'VALIDATION_ERROR',
      'Test 8: Invalid Assistance Type Rejected (HTTP 400)',
      `Status: ${badTypeRes.statusCode}`
    );

    // ==========================================
    // TEST 9: Unauthorized status transition rejected
    // ==========================================
    const victimTransitionRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/status`,
      headers: { Authorization: `Bearer ${victim1Token}` },
      body: {
        status: 'approved'
      }
    });

    assert(
      victimTransitionRes.statusCode === 403 &&
      victimTransitionRes.body.success === false &&
      victimTransitionRes.body.error.code === 'FORBIDDEN_STATUS_TRANSITION',
      'Test 9: Unauthorized Role Cannot Transition Status (HTTP 403)',
      `Status: ${victimTransitionRes.statusCode}`
    );

    // ==========================================
    // TEST 10: Authorized NGO/Admin status transition works
    // ==========================================
    // Transition pending -> approved
    const approveRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/status`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        status: 'approved',
        notes: 'Red Crescent has allocated resources from Sector Hub'
      }
    });

    // Transition approved -> assigned
    const assignRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/status`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        status: 'assigned',
        assignedTo: volunteerId,
        notes: 'Dispatched to volunteer team'
      }
    });

    assert(
      approveRes.statusCode === 200 &&
      assignRes.statusCode === 200 &&
      assignRes.body.data.reliefRequest.status === 'assigned' &&
      assignRes.body.data.reliefRequest.assignedTo === volunteerId,
      'Test 10: Authorized Status Transition Works (Approved -> Assigned)',
      `Status: ${assignRes.statusCode}`
    );

    // ==========================================
    // TEST 11: Admin can manage request & fulfill
    // ==========================================
    const fulfillRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/status`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        status: 'fulfilled',
        notes: 'All items delivered and survivors evacuated'
      }
    });

    assert(
      fulfillRes.statusCode === 200 &&
      fulfillRes.body.data.reliefRequest.status === 'fulfilled' &&
      fulfillRes.body.data.reliefRequest.fulfilledAt !== null,
      'Test 11: Admin Can Manage & Fulfill Request (HTTP 200)',
      `Status: ${fulfillRes.statusCode}`
    );

    // ==========================================
    // TEST 12: ReliefRequest correctly references Emergency
    // ==========================================
    const getRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/relief-requests/${reliefRequestId}`,
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert(
      getRes.statusCode === 200 &&
      getRes.body.data.reliefRequest.emergencyId?._id === unverifiedEmergId &&
      getRes.body.data.reliefRequest.emergencyId?.reportedBy?.name === 'Victim One',
      'Test 12: ReliefRequest Correctly References and Populates Emergency',
      `Emergency Title: ${getRes.body?.data?.reliefRequest?.emergencyId?.title}`
    );

    // ==========================================
    // TEST 13: Emergency information is correctly inherited
    // ==========================================
    const reqLocation = getRes.body?.data?.reliefRequest?.location;
    assert(
      reqLocation &&
      reqLocation.coordinates[0] === -122.42 &&
      reqLocation.coordinates[1] === 37.78 &&
      reqLocation.address === '101 Market St',
      'Test 13: Emergency Location and Coordinates are Correctly Inherited',
      `Coordinates: [${reqLocation?.coordinates?.join(', ')}]`
    );

    // ==========================================
    // TEST 14: Filtering works
    // ==========================================
    const filterStatusRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/relief-requests?status=fulfilled',
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert(
      filterStatusRes.statusCode === 200 &&
      Array.isArray(filterStatusRes.body.data.reliefRequests) &&
      filterStatusRes.body.data.reliefRequests.length >= 1 &&
      filterStatusRes.body.data.reliefRequests.every((r) => r.status === 'fulfilled'),
      'Test 14: Filtering by Status/Priority Works',
      `Count: ${filterStatusRes.body?.data?.reliefRequests?.length}`
    );

    // ==========================================
    // TEST 15: Soft delete/cancellation protection works
    // ==========================================
    // Cannot delete fulfilled request
    const lockedDeleteRes = await makeRequest(TEST_PORT, {
      method: 'DELETE',
      path: `/api/v1/relief-requests/${reliefRequestId}`,
      headers: { Authorization: `Bearer ${ngoToken}` }
    });

    assert(
      lockedDeleteRes.statusCode === 400 &&
      lockedDeleteRes.body.error.code === 'REQUEST_LOCKED',
      'Test 15: Cannot Cancel / Delete Request in Fulfilled State (Locked) (HTTP 400)',
      `Status: ${lockedDeleteRes.statusCode}`
    );

    console.log('\n======================================================');
    console.log(` Test Summary: ${passCount}/${testCount} Tests Passed`);
    console.log('======================================================');

    if (passCount === testCount) {
      console.log('ALL M4 BACKEND TESTS PASSED SUCCESSFULLY!\n');
    } else {
      console.error('SOME TESTS FAILED!\n');
      process.exit(1);
    }
  } catch (err) {
    console.error('Fatal Test Execution Error:', err);
    process.exit(1);
  } finally {
    if (server) server.close();
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    process.exit(passCount === testCount ? 0 : 1);
  }
};

runReliefTests();
