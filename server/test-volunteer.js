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

const runVolunteerTests = async () => {
  console.log('======================================================');
  console.log(' Starting LifeLink Module 5 (M5) Verification Suite');
  console.log('======================================================\n');

  let mongod = null;
  let server = null;
  const TEST_PORT = 5005;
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
    console.log('[Setup] In-Memory MongoDB connected successfully.\n');

    await new Promise((resolve) => {
      server = app.listen(TEST_PORT, () => {
        console.log(`[Setup] Express test server listening on port ${TEST_PORT}.\n`);
        resolve();
      });
    });

    // 1. Create test users: 1 Victim, 2 Volunteers, 1 NGO, 1 Hospital, 1 Admin
    const victimRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Victim Citizen',
        email: 'victim.m5@lifelink.org',
        password: 'Password123!',
        role: 'victim',
        phone: '+15551230001'
      }
    });
    const victimToken = victimRes.body.data.token;
    const victimId = victimRes.body.data.user._id;

    const vol1Res = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Arjun Rescue Specialist',
        email: 'arjun.vol@lifelink.org',
        password: 'Password123!',
        role: 'volunteer',
        phone: '+15551230002'
      }
    });
    const vol1Token = vol1Res.body.data.token;
    const vol1Id = vol1Res.body.data.user._id;

    const vol2Res = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Dr. Priya Medic',
        email: 'priya.vol@lifelink.org',
        password: 'Password123!',
        role: 'volunteer',
        phone: '+15551230003'
      }
    });
    const vol2Token = vol2Res.body.data.token;
    const vol2Id = vol2Res.body.data.user._id;

    const ngoRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Red Crescent Relief Hub',
        email: 'hub.ngo@lifelink.org',
        password: 'Password123!',
        role: 'ngo',
        phone: '+15551230004',
        organization: 'Red Crescent Global'
      }
    });
    const ngoToken = ngoRes.body.data.token;

    const hospRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Metro General Hospital',
        email: 'er.hosp@lifelink.org',
        password: 'Password123!',
        role: 'hospital',
        phone: '+15551230005',
        organization: 'Metro Trauma Center'
      }
    });
    const hospToken = hospRes.body.data.token;

    const adminRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      headers: { 'x-admin-key': process.env.ADMIN_PROVISION_KEY },
      body: {
        name: 'Disaster Commander',
        email: 'commander.m5@lifelink.org',
        password: 'Password123!',
        role: 'admin',
        phone: '+15551230006'
      }
    });
    const adminToken = adminRes.body.data.token;

    // SECTION 1: Profile Lifecycle Tests
    // Test 1: Volunteer 1 creates profile
    const createProf1 = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/volunteers/profile',
      headers: { Authorization: `Bearer ${vol1Token}` },
      body: {
        skills: [
          { name: 'Water Search & Rescue', category: 'rescue', proficiency: 'expert' },
          { name: 'Emergency Vehicle Operation', category: 'transportation', proficiency: 'expert' }
        ],
        preferredAssistanceTypes: ['rescue', 'transportation'],
        location: {
          coordinates: [77.2090, 28.6139] // New Delhi
        },
        address: 'Connaught Place, New Delhi',
        experience: '5 years emergency rapid response in disaster flooding',
        emergencyContact: '+15559990001'
      }
    });

    assert(
      createProf1.statusCode === 201 && createProf1.body.data?.profile?.skills?.length === 2,
      'Test 1: Authenticated Volunteer creates profile (HTTP 201)',
      JSON.stringify(createProf1.body)
    );

    // Test 2: Duplicate profile creation rejected
    const duplicateProf = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/volunteers/profile',
      headers: { Authorization: `Bearer ${vol1Token}` },
      body: {
        experience: 'Another profile attempt'
      }
    });

    assert(
      duplicateProf.statusCode === 400 && duplicateProf.body.error?.code === 'PROFILE_EXISTS',
      'Test 2: Duplicate profile creation prevented (HTTP 400)',
      JSON.stringify(duplicateProf.body)
    );

    // Test 3: Get own profile
    const getOwn = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/volunteers/me',
      headers: { Authorization: `Bearer ${vol1Token}` }
    });

    assert(
      getOwn.statusCode === 200 && getOwn.body.data?.profile?.userId?.name === 'Arjun Rescue Specialist',
      'Test 3: Get own profile with populated user details (HTTP 200)',
      JSON.stringify(getOwn.body)
    );

    // Test 4: Update own profile
    const updateOwn = await makeRequest(TEST_PORT, {
      method: 'PUT',
      path: '/api/v1/volunteers/me',
      headers: { Authorization: `Bearer ${vol1Token}` },
      body: {
        experience: 'Updated 6 years emergency rapid response experience',
        skills: [
          { name: 'Water Search & Rescue', category: 'rescue', proficiency: 'expert' },
          { name: 'Emergency Vehicle Operation', category: 'transportation', proficiency: 'expert' },
          { name: 'Flood Evacuation', category: 'evacuation', proficiency: 'expert' }
        ]
      }
    });

    assert(
      updateOwn.statusCode === 200 && updateOwn.body.data?.profile?.skills?.length === 3,
      'Test 4: Update own profile succeeds (HTTP 200)',
      JSON.stringify(updateOwn.body)
    );

    // Test 5: Non-volunteer cannot create profile
    const victimCreateProf = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/volunteers/profile',
      headers: { Authorization: `Bearer ${victimToken}` },
      body: {
        skills: [{ name: 'Fake Skill', category: 'other' }]
      }
    });

    assert(
      victimCreateProf.statusCode === 403,
      'Test 5: Non-volunteer (Victim) cannot create volunteer profile (HTTP 403)',
      JSON.stringify(victimCreateProf.body)
    );

    // Test 6: Volunteer 2 initializes profile
    const createProf2 = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/volunteers/profile',
      headers: { Authorization: `Bearer ${vol2Token}` },
      body: {
        skills: [
          { name: 'Triage & Trauma Care', category: 'medical', proficiency: 'expert' },
          { name: 'Paramedic CPR', category: 'first_aid', proficiency: 'expert' }
        ],
        preferredAssistanceTypes: ['medical'],
        location: {
          coordinates: [77.2200, 28.6300] // ~2km from Vol 1
        },
        address: 'Barakhamba Road, New Delhi',
        isAvailable: true,
        availabilityStatus: 'available'
      }
    });

    assert(
      createProf2.statusCode === 201 && createProf2.body.data?.profile?.userId?.name === 'Dr. Priya Medic',
      'Test 6: Volunteer 2 initializes profile independently (HTTP 201)',
      JSON.stringify(createProf2.body)
    );

    // SECTION 2: Availability Tests
    // Test 7: Update availability status
    const updateAvail = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: '/api/v1/volunteers/availability',
      headers: { Authorization: `Bearer ${vol1Token}` },
      body: {
        availabilityStatus: 'unavailable',
        isAvailable: false
      }
    });

    assert(
      updateAvail.statusCode === 200 && updateAvail.body.data?.availabilityStatus === 'unavailable',
      'Test 7: Quick availability toggle updates status (HTTP 200)',
      JSON.stringify(updateAvail.body)
    );

    // Test 8: Invalid availability status rejected
    const invalidAvail = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: '/api/v1/volunteers/availability',
      headers: { Authorization: `Bearer ${vol1Token}` },
      body: {
        availabilityStatus: 'vacationing'
      }
    });

    assert(
      invalidAvail.statusCode === 400,
      'Test 8: Invalid availability status rejected (HTTP 400)',
      JSON.stringify(invalidAvail.body)
    );

    // Restore Vol 1 to available
    await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: '/api/v1/volunteers/availability',
      headers: { Authorization: `Bearer ${vol1Token}` },
      body: {
        availabilityStatus: 'available',
        isAvailable: true
      }
    });

    // SECTION 3: Skills & Filtering Tests
    // Test 9: Skill category validation
    const invalidSkill = await makeRequest(TEST_PORT, {
      method: 'PUT',
      path: '/api/v1/volunteers/me',
      headers: { Authorization: `Bearer ${vol1Token}` },
      body: {
        skills: [{ name: 'Invalid Cat Skill', category: 'nuclear_physics' }]
      }
    });

    assert(
      invalidSkill.statusCode === 400,
      'Test 9: Invalid skill category rejected (HTTP 400)',
      JSON.stringify(invalidSkill.body)
    );

    // Test 10: Assistance type filtering
    const filterAssistance = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/volunteers?assistanceType=medical',
      headers: { Authorization: `Bearer ${ngoToken}` }
    });

    assert(
      filterAssistance.statusCode === 200 &&
      filterAssistance.body.data?.volunteers?.length === 1 &&
      filterAssistance.body.data?.volunteers[0]?.userId?.name === 'Dr. Priya Medic',
      'Test 10: Assistance type filtering retrieves matching volunteers (HTTP 200)',
      JSON.stringify(filterAssistance.body)
    );

    // SECTION 4: Proximity Search Tests
    // Test 11: Nearby volunteer search
    const nearbyRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/volunteers/nearby?longitude=77.2090&latitude=28.6139&radius=15000',
      headers: { Authorization: `Bearer ${ngoToken}` }
    });

    assert(
      nearbyRes.statusCode === 200 && Array.isArray(nearbyRes.body.data) && nearbyRes.body.data.length >= 2,
      'Test 11: Nearby volunteer geospatial search returns candidates (HTTP 200)',
      JSON.stringify(nearbyRes.body)
    );

    // Test 12: Distance proximity calculation included
    const hasDist = nearbyRes.body.data?.some((v) => typeof v.distanceKm === 'number');
    assert(
      hasDist,
      'Test 12: Proximity search returns calculated distance in km',
      JSON.stringify(nearbyRes.body)
    );

    // SECTION 5: Emergency & Relief Request Preparation for Assignment
    // Create Emergency report and verify it
    const emergRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/emergencies',
      headers: { Authorization: `Bearer ${victimToken}` },
      body: {
        title: 'Trapped by Sudden Flash Flood',
        description: '3 family members stranded on residential roof surrounded by rising water',
        emergencyType: 'trapped',
        severity: 'critical',
        location: {
          type: 'Point',
          coordinates: [77.2100, 28.6150]
        },
        address: 'Yamuna Floodplain, New Delhi'
      }
    });
    const emergencyId = emergRes.body.data.emergency._id;

    // Verify emergency via admin
    await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/emergencies/${emergencyId}/status`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        status: 'verified',
        notes: 'Verified by drone telemetry and local flood control board'
      }
    });

    // Create Relief Request
    const reliefRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-requests',
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        emergencyId,
        title: 'Swift Boat Rescue & Immediate Evacuation',
        description: 'Deploy inflatable motorized boat and rescue swimmers',
        assistanceType: 'rescue',
        priority: 'P1_URGENT',
        requestedItems: [
          { name: 'Rescue Boat', category: 'rescue', quantity: 1, unit: 'boat' }
        ]
      }
    });
    const reliefRequestId = reliefRes.body.data.reliefRequest._id;

    // SECTION 6: Volunteer Matching Engine
    // Test 13: Matching engine finds best volunteer for relief request
    const matchRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/volunteers/match/${reliefRequestId}`,
      headers: { Authorization: `Bearer ${ngoToken}` }
    });

    assert(
      matchRes.statusCode === 200 &&
      Array.isArray(matchRes.body.data?.recommendedVolunteers) &&
      matchRes.body.data?.recommendedVolunteers[0]?.userId?.name === 'Arjun Rescue Specialist',
      'Test 13: Rule-based matching engine ranks rescue specialist #1 for rescue relief request',
      JSON.stringify(matchRes.body)
    );

    // SECTION 7: Assignment Integration Tests
    // Test 14: Authorized NGO assigns volunteer to ReliefRequest
    const assignRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/assign`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        volunteerUserId: vol1Id,
        notes: 'Dispatched to rooftop flood rescue'
      }
    });

    assert(
      assignRes.statusCode === 200 &&
      assignRes.body.data?.reliefRequest?.assignedTo?._id === vol1Id &&
      assignRes.body.data?.reliefRequest?.status === 'assigned',
      'Test 14: Authorized NGO assigns volunteer to ReliefRequest (HTTP 200)',
      JSON.stringify(assignRes.body)
    );

    // Test 15: Non-volunteer assignment rejected
    const assignVictim = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/assign`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        volunteerUserId: victimId
      }
    });

    assert(
      assignVictim.statusCode === 400 && assignVictim.body.error?.code === 'INVALID_VOLUNTEER_USER',
      'Test 15: Non-volunteer assignment rejected (HTTP 400)',
      JSON.stringify(assignVictim.body)
    );

    // Test 16: Unavailable / Busy volunteer assignment rejected
    // Vol 1 is now marked busy after assignment. Attempting to assign Vol 1 again to another request:
    const assignBusy = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/assign`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        volunteerUserId: vol1Id
      }
    });

    assert(
      assignBusy.statusCode === 400 && assignBusy.body.error?.code === 'VOLUNTEER_UNAVAILABLE',
      'Test 16: Busy/unavailable volunteer assignment rejected (HTTP 400)',
      JSON.stringify(assignBusy.body)
    );

    // Test 17: Unauthorized role cannot assign (Victim gets HTTP 403)
    const victimAssign = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/assign`,
      headers: { Authorization: `Bearer ${victimToken}` },
      body: {
        volunteerUserId: vol2Id
      }
    });

    assert(
      victimAssign.statusCode === 403,
      'Test 17: Unauthorized role (Victim) cannot assign volunteers (HTTP 403)',
      JSON.stringify(victimAssign.body)
    );

    // Test 18: Assignment to nonexistent ReliefRequest rejected (HTTP 404)
    const fakeReliefId = new mongoose.Types.ObjectId().toString();
    const fakeAssign = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${fakeReliefId}/assign`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        volunteerUserId: vol2Id
      }
    });

    assert(
      fakeAssign.statusCode === 404,
      'Test 18: Assignment to nonexistent ReliefRequest rejected (HTTP 404)',
      JSON.stringify(fakeAssign.body)
    );

    // Test 19: Check Volunteer 1 profile workload was updated
    const vol1Check = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/volunteers/me',
      headers: { Authorization: `Bearer ${vol1Token}` }
    });

    assert(
      vol1Check.statusCode === 200 &&
      vol1Check.body.data?.profile?.totalAssignments === 1 &&
      vol1Check.body.data?.profile?.availabilityStatus === 'busy',
      'Test 19: Assignment updates volunteer workload counter and sets status to busy',
      JSON.stringify(vol1Check.body)
    );

    // Test 20: Assigned volunteer advances status to in_progress (M4 lifecycle sync)
    const startMission = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/status`,
      headers: { Authorization: `Bearer ${vol1Token}` },
      body: {
        status: 'in_progress',
        notes: 'Boat in water, heading to residential rooftop'
      }
    });

    assert(
      startMission.statusCode === 200 && startMission.body.data?.reliefRequest?.status === 'in_progress',
      'Test 20: Assigned volunteer accepts and transitions mission to in_progress (HTTP 200)',
      JSON.stringify(startMission.body)
    );

    // Test 21: Assigned volunteer completes mission (advances to fulfilled, restoring availability)
    const fulfillMission = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-requests/${reliefRequestId}/status`,
      headers: { Authorization: `Bearer ${vol1Token}` },
      body: {
        status: 'fulfilled',
        notes: '3 victims safely evacuated to high ground relief shelter'
      }
    });

    assert(
      fulfillMission.statusCode === 200 && fulfillMission.body.data?.reliefRequest?.status === 'fulfilled',
      'Test 21: Mission completed and status marked fulfilled (HTTP 200)',
      JSON.stringify(fulfillMission.body)
    );

    // Verify volunteer profile completion count and restored availability
    const vol1CompletedCheck = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/volunteers/me',
      headers: { Authorization: `Bearer ${vol1Token}` }
    });

    assert(
      vol1CompletedCheck.statusCode === 200 &&
      vol1CompletedCheck.body.data?.profile?.completedAssignments === 1 &&
      vol1CompletedCheck.body.data?.profile?.availabilityStatus === 'available',
      'Test 22: Fulfilling mission increments completedAssignments and restores available status',
      JSON.stringify(vol1CompletedCheck.body)
    );

    // SECTION 8: RBAC & Directory Scoping Tests
    // Test 23: Victim cannot access unrestricted volunteer directory
    const victimDir = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/volunteers',
      headers: { Authorization: `Bearer ${victimToken}` }
    });

    assert(
      victimDir.statusCode === 403 && victimDir.body.error?.code === 'FORBIDDEN_DIRECTORY_ACCESS',
      'Test 23: Victim cannot access unrestricted volunteer directory (HTTP 403)',
      JSON.stringify(victimDir.body)
    );

    // Test 24: NGO can access operational volunteer directory
    const ngoDir = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/volunteers',
      headers: { Authorization: `Bearer ${ngoToken}` }
    });

    assert(
      ngoDir.statusCode === 200 && Array.isArray(ngoDir.body.data?.volunteers),
      'Test 24: NGO can access operational volunteer directory (HTTP 200)',
      JSON.stringify(ngoDir.body)
    );

    // Test 25: Hospital can access operational volunteer directory
    const hospDir = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/volunteers',
      headers: { Authorization: `Bearer ${hospToken}` }
    });

    assert(
      hospDir.statusCode === 200 && Array.isArray(hospDir.body.data?.volunteers),
      'Test 25: Hospital can access operational volunteer directory (HTTP 200)',
      JSON.stringify(hospDir.body)
    );

    // Test 26: Admin has full access to volunteer directory
    const adminDir = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/volunteers',
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert(
      adminDir.statusCode === 200 && adminDir.body.data?.volunteers?.length >= 2,
      'Test 26: Admin has full access to volunteer directory (HTTP 200)',
      JSON.stringify(adminDir.body)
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

    if (passCount === testCount && testCount >= 24) {
      console.log('ALL M5 BACKEND TESTS PASSED SUCCESSFULLY!\n');
      process.exit(0);
    } else {
      console.error('SOME M5 TESTS FAILED!\n');
      process.exit(1);
    }
  }
};

runVolunteerTests();
