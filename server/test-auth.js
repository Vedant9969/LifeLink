require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('./src/app');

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

const runAuthTests = async () => {
  console.log('====================================================');
  console.log(' Starting LifeLink Module 2 (M2) Verification Suite');
  console.log('====================================================\n');

  let mongod = null;
  let server = null;
  const TEST_PORT = 5002;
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

    // ==========================================
    // TEST 1: Successful Registration
    // ==========================================
    const victimRegistration = {
      name: 'Sarah Connor',
      email: 'sarah.victim@lifelink.org',
      password: 'StrongPassword123!',
      role: 'victim',
      phone: '+1 555-0100',
      location: {
        type: 'Point',
        coordinates: [-122.4194, 37.7749],
        address: 'Zone B Shelter'
      }
    };

    const regRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: victimRegistration
    });

    assert(
      regRes.statusCode === 201 &&
      regRes.body.success === true &&
      regRes.body.data.token &&
      regRes.body.data.user.email === 'sarah.victim@lifelink.org' &&
      regRes.body.data.user.password === undefined,
      'Test Successful Registration (Victim)',
      `Status: ${regRes.statusCode}, body: ${JSON.stringify(regRes.body)}`
    );

    const victimToken = regRes.body?.data?.token;

    // ==========================================
    // TEST 2: Duplicate Registration Prevention
    // ==========================================
    const dupRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: victimRegistration
    });

    assert(
      dupRes.statusCode === 409 &&
      dupRes.body.success === false &&
      dupRes.body.error.code === 'EMAIL_ALREADY_EXISTS',
      'Test Duplicate Registration Prevention',
      `Status: ${dupRes.statusCode}, Code: ${dupRes.body?.error?.code}`
    );

    // ==========================================
    // TEST 3: Successful Login
    // ==========================================
    const loginRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/login',
      body: {
        email: 'sarah.victim@lifelink.org',
        password: 'StrongPassword123!'
      }
    });

    assert(
      loginRes.statusCode === 200 &&
      loginRes.body.success === true &&
      loginRes.body.data.token &&
      loginRes.body.data.user.password === undefined,
      'Test Successful Login',
      `Status: ${loginRes.statusCode}`
    );

    // ==========================================
    // TEST 4: Incorrect Password Handling
    // ==========================================
    const badPassRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/login',
      body: {
        email: 'sarah.victim@lifelink.org',
        password: 'WrongPassword999!'
      }
    });

    assert(
      badPassRes.statusCode === 401 &&
      badPassRes.body.success === false &&
      badPassRes.body.error.code === 'INVALID_CREDENTIALS',
      'Test Incorrect Password Rejection',
      `Status: ${badPassRes.statusCode}, Code: ${badPassRes.body?.error?.code}`
    );

    // ==========================================
    // TEST 5: /auth/me with Valid Authentication
    // ==========================================
    const meValidRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/auth/me',
      headers: {
        Authorization: `Bearer ${victimToken}`
      }
    });

    assert(
      meValidRes.statusCode === 200 &&
      meValidRes.body.success === true &&
      meValidRes.body.data.user.email === 'sarah.victim@lifelink.org' &&
      meValidRes.body.data.user.password === undefined,
      'Test /auth/me with Valid Authentication',
      `Status: ${meValidRes.statusCode}`
    );

    // ==========================================
    // TEST 6: /auth/me without Authentication
    // ==========================================
    const meUnauthRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/auth/me'
    });

    assert(
      meUnauthRes.statusCode === 401 &&
      meUnauthRes.body.success === false &&
      meUnauthRes.body.error.code === 'AUTH_TOKEN_MISSING',
      'Test /auth/me without Authentication Token',
      `Status: ${meUnauthRes.statusCode}, Code: ${meUnauthRes.body?.error?.code}`
    );

    // ==========================================
    // TEST 7: Profile Update
    // ==========================================
    const updateRes = await makeRequest(TEST_PORT, {
      method: 'PUT',
      path: '/api/v1/auth/profile',
      headers: {
        Authorization: `Bearer ${victimToken}`
      },
      body: {
        phone: '+1 555-9999',
        organization: 'Independent Citizen Survivor'
      }
    });

    assert(
      updateRes.statusCode === 200 &&
      updateRes.body.success === true &&
      updateRes.body.data.user.phone === '+1 555-9999' &&
      updateRes.body.data.user.organization === 'Independent Citizen Survivor',
      'Test User Profile Update',
      `Status: ${updateRes.statusCode}, Phone: ${updateRes.body?.data?.user?.phone}`
    );

    // ==========================================
    // TEST 8: Role-Based Authorization (Victim denied from Admin route)
    // ==========================================
    const rbacDeniedRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/auth/admin-check',
      headers: {
        Authorization: `Bearer ${victimToken}`
      }
    });

    assert(
      rbacDeniedRes.statusCode === 403 &&
      rbacDeniedRes.body.success === false &&
      rbacDeniedRes.body.error.code === 'FORBIDDEN_ROLE',
      'Test RBAC: Non-Admin Access Denied (HTTP 403)',
      `Status: ${rbacDeniedRes.statusCode}, Code: ${rbacDeniedRes.body?.error?.code}`
    );

    // ==========================================
    // TEST 9: Role-Based Authorization (Admin granted to Admin route)
    // ==========================================
    const adminRegRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      headers: { 'x-admin-key': process.env.ADMIN_PROVISION_KEY },
      body: {
        name: 'Commander Shepard',
        email: 'commander.admin@lifelink.org',
        password: 'AdminCommand2024!',
        role: 'admin',
        organization: 'National Disaster Response Directorate'
      }
    });

    const adminToken = adminRegRes.body?.data?.token;

    const rbacGrantedRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/auth/admin-check',
      headers: {
        Authorization: `Bearer ${adminToken}`
      }
    });

    assert(
      rbacGrantedRes.statusCode === 200 &&
      rbacGrantedRes.body.success === true &&
      rbacGrantedRes.body.data.role === 'admin',
      'Test RBAC: Admin Access Granted (HTTP 200)',
      `Status: ${rbacGrantedRes.statusCode}`
    );

    console.log('\n====================================================');
    console.log(` Test Summary: ${passCount}/${testCount} Tests Passed`);
    console.log('====================================================');

    if (passCount === testCount) {
      console.log('ALL M2 BACKEND TESTS PASSED SUCCESSFULLY!\n');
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

runAuthTests();
