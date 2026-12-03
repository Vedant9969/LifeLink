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

const runEmergencyTests = async () => {
  console.log('======================================================');
  console.log(' Starting LifeLink Module 3 (M3) Verification Suite');
  console.log('======================================================\n');

  let mongod = null;
  let server = null;
  const TEST_PORT = 5003;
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

    // Register test users: Victim 1, Victim 2, NGO, Admin
    const regVictim1 = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: { name: 'Alice Victim', email: 'alice@lifelink.org', password: 'Password123!', role: 'victim', phone: '+1-555-1111' }
    });
    const victim1Token = regVictim1.body.data.token;
    const victim1Id = regVictim1.body.data.user._id;

    const regVictim2 = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: { name: 'Bob Victim', email: 'bob@lifelink.org', password: 'Password123!', role: 'victim', phone: '+1-555-2222' }
    });
    const victim2Token = regVictim2.body.data.token;

    const regNgo = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: { name: 'Direct Relief NGO', email: 'relief@ngo.org', password: 'Password123!', role: 'ngo', organization: 'Red Crescent First Response' }
    });
    const ngoToken = regNgo.body.data.token;

    const regAdmin = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      headers: { 'x-admin-key': process.env.ADMIN_PROVISION_KEY },
      body: { name: 'Command Center Admin', email: 'commander@lifelink.org', password: 'Password123!', role: 'admin' }
    });
    const adminToken = regAdmin.body.data.token;

    let testEmergencyId = null;

    // ==========================================
    // TEST 1: Authenticated victim creates emergency
    // ==========================================
    const createRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/emergencies',
      headers: { Authorization: `Bearer ${victim1Token}` },
      body: {
        title: 'Flash Flood Flashpoint at Riverside Ward',
        description: 'Water rising rapidly into second story of apartment complex. Elderly residents trapped.',
        emergencyType: 'trapped',
        severity: 'high',
        location: {
          type: 'Point',
          coordinates: [-122.4194, 37.7749]
        },
        address: '450 Waterfront Drive, Sector 4',
        peopleAffected: 6
      }
    });

    testEmergencyId = createRes.body?.data?.emergency?._id;

    assert(
      createRes.statusCode === 201 &&
      createRes.body.success === true &&
      testEmergencyId &&
      createRes.body.data.emergency.reportedBy === victim1Id &&
      createRes.body.data.emergency.status === 'reported' &&
      createRes.body.data.emergency.statusHistory.length === 1,
      'Test 1: Authenticated Victim Creates Emergency Report',
      `Status: ${createRes.statusCode}, body: ${JSON.stringify(createRes.body)}`
    );

    // ==========================================
    // TEST 2: Unauthenticated user cannot create emergency
    // ==========================================
    const unauthRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/emergencies',
      body: {
        title: 'Rogue Report',
        description: 'Should fail with 401 unauthenticated',
        emergencyType: 'medical',
        location: { coordinates: [0, 0] }
      }
    });

    assert(
      unauthRes.statusCode === 401 &&
      unauthRes.body.success === false &&
      unauthRes.body.error.code === 'AUTH_TOKEN_MISSING',
      'Test 2: Unauthenticated User Cannot Create Emergency (HTTP 401)',
      `Status: ${unauthRes.statusCode}`
    );

    // ==========================================
    // TEST 3: Victim can retrieve own emergencies
    // ==========================================
    const myRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/emergencies/my',
      headers: { Authorization: `Bearer ${victim1Token}` }
    });

    assert(
      myRes.statusCode === 200 &&
      myRes.body.success === true &&
      Array.isArray(myRes.body.data.emergencies) &&
      myRes.body.data.emergencies.some((e) => e._id === testEmergencyId),
      'Test 3: Victim Can Retrieve Own Emergencies (/my)',
      `Count: ${myRes.body?.data?.emergencies?.length}`
    );

    // ==========================================
    // TEST 4: Victim cannot modify another user's emergency
    // ==========================================
    const stealEditRes = await makeRequest(TEST_PORT, {
      method: 'PUT',
      path: `/api/v1/emergencies/${testEmergencyId}`,
      headers: { Authorization: `Bearer ${victim2Token}` },
      body: {
        title: 'Tampered Title by Unauthorized Victim'
      }
    });

    assert(
      stealEditRes.statusCode === 403 &&
      stealEditRes.body.success === false &&
      stealEditRes.body.error.code === 'FORBIDDEN_MODIFICATION',
      'Test 4: Victim Cannot Modify Another User\'s Emergency (HTTP 403)',
      `Status: ${stealEditRes.statusCode}, Code: ${stealEditRes.body?.error?.code}`
    );

    // ==========================================
    // TEST 5: Invalid coordinates rejected
    // ==========================================
    const badCoordRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/emergencies',
      headers: { Authorization: `Bearer ${victim1Token}` },
      body: {
        title: 'Out of Range Coordinates',
        description: 'Testing validation on latitude > 90',
        emergencyType: 'medical',
        location: { coordinates: [-122, 185] } // Invalid latitude
      }
    });

    assert(
      badCoordRes.statusCode === 400 &&
      badCoordRes.body.success === false &&
      badCoordRes.body.error.code === 'VALIDATION_ERROR',
      'Test 5: Invalid GeoJSON Coordinates Rejected (HTTP 400)',
      `Status: ${badCoordRes.statusCode}`
    );

    // ==========================================
    // TEST 6: Invalid severity rejected
    // ==========================================
    const badSeverityRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/emergencies',
      headers: { Authorization: `Bearer ${victim1Token}` },
      body: {
        title: 'Invalid Severity Test',
        description: 'Testing validation on non-enum severity level',
        emergencyType: 'medical',
        severity: 'apocalyptic', // Invalid severity
        location: { coordinates: [-122, 37] }
      }
    });

    assert(
      badSeverityRes.statusCode === 400 &&
      badSeverityRes.body.success === false &&
      badSeverityRes.body.error.code === 'VALIDATION_ERROR',
      'Test 6: Invalid Severity Level Rejected (HTTP 400)',
      `Status: ${badSeverityRes.statusCode}`
    );

    // ==========================================
    // TEST 7: Invalid status transition rejected
    // ==========================================
    const badTransitionRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/emergencies/${testEmergencyId}/status`,
      headers: { Authorization: `Bearer ${victim1Token}` },
      body: {
        status: 'verified' // Victims cannot self-verify reports!
      }
    });

    assert(
      badTransitionRes.statusCode === 403 &&
      badTransitionRes.body.success === false &&
      badTransitionRes.body.error.code === 'FORBIDDEN_STATUS_TRANSITION',
      'Test 7: Unauthorized Status Transition Rejected (HTTP 403)',
      `Status: ${badTransitionRes.statusCode}, Code: ${badTransitionRes.body?.error?.code}`
    );

    // ==========================================
    // TEST 8: Admin can manage emergency & verify
    // ==========================================
    const adminVerifyRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/emergencies/${testEmergencyId}/status`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        status: 'verified',
        priority: 'P1_URGENT',
        notes: 'Confirmed by drone reconnaissance; dispatch authorized.'
      }
    });

    assert(
      adminVerifyRes.statusCode === 200 &&
      adminVerifyRes.body.success === true &&
      adminVerifyRes.body.data.emergency.status === 'verified' &&
      adminVerifyRes.body.data.emergency.triageInfo.verifiedBy !== null &&
      adminVerifyRes.body.data.emergency.triageInfo.priority === 'P1_URGENT',
      'Test 8: Admin Can Manage & Verify Emergency (Triage)',
      `Status: ${adminVerifyRes.statusCode}`
    );

    // ==========================================
    // TEST 9: Unauthorized role receives HTTP 403 on non-allowed actions
    // ==========================================
    const victimTamperOtherRes = await makeRequest(TEST_PORT, {
      method: 'DELETE',
      path: `/api/v1/emergencies/${testEmergencyId}`,
      headers: { Authorization: `Bearer ${victim2Token}` }
    });

    assert(
      victimTamperOtherRes.statusCode === 403 &&
      victimTamperOtherRes.body.success === false &&
      victimTamperOtherRes.body.error.code === 'FORBIDDEN_DELETION',
      'Test 9: Unauthorized Role Receives HTTP 403 on Protected Action',
      `Status: ${victimTamperOtherRes.statusCode}, Code: ${victimTamperOtherRes.body?.error?.code}`
    );

    // ==========================================
    // TEST 10: Emergency retrieval works (GET /:id)
    // ==========================================
    const getSingleRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/emergencies/${testEmergencyId}`,
      headers: { Authorization: `Bearer ${ngoToken}` }
    });

    assert(
      getSingleRes.statusCode === 200 &&
      getSingleRes.body.success === true &&
      getSingleRes.body.data.emergency._id === testEmergencyId &&
      getSingleRes.body.data.emergency.reportedBy.name === 'Alice Victim',
      'Test 10: Emergency Retrieval Works with Population (GET /:id)',
      `Status: ${getSingleRes.statusCode}`
    );

    // ==========================================
    // TEST 11: Emergency status update works for authorized role (NGO review)
    // ==========================================
    // Create emergency 2 for NGO testing
    const createNgoTestEmerg = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/emergencies',
      headers: { Authorization: `Bearer ${victim1Token}` },
      body: {
        title: 'Shelter Roof Collapsed',
        description: 'Need tarps and emergency support',
        emergencyType: 'shelter',
        severity: 'medium',
        location: { coordinates: [-122.4, 37.7] }
      }
    });
    const emerg2Id = createNgoTestEmerg.body.data.emergency._id;

    const ngoReviewRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/emergencies/${emerg2Id}/status`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        status: 'under_review',
        notes: 'NGO assessing localized inventory before dispatch'
      }
    });

    assert(
      ngoReviewRes.statusCode === 200 &&
      ngoReviewRes.body.success === true &&
      ngoReviewRes.body.data.emergency.status === 'under_review',
      'Test 11: Emergency Status Transition Works for Authorized Role (NGO Review)',
      `Status: ${ngoReviewRes.statusCode}`
    );

    // ==========================================
    // TEST 12: Delete/cancel protection works
    // ==========================================
    const victimCancelRes = await makeRequest(TEST_PORT, {
      method: 'DELETE',
      path: `/api/v1/emergencies/${emerg2Id}`,
      headers: { Authorization: `Bearer ${victim1Token}` }
    });

    assert(
      victimCancelRes.statusCode === 200 &&
      victimCancelRes.body.success === true &&
      victimCancelRes.body.data.cancelled === true,
      'Test 12: Delete / Cancel Protection Works for Owner Victim',
      `Status: ${victimCancelRes.statusCode}`
    );

    console.log('\n======================================================');
    console.log(` Test Summary: ${passCount}/${testCount} Tests Passed`);
    console.log('======================================================');

    if (passCount === testCount) {
      console.log('ALL M3 BACKEND TESTS PASSED SUCCESSFULLY!\n');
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

runEmergencyTests();
