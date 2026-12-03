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

const runResourceTests = async () => {
  console.log('======================================================');
  console.log(' Starting LifeLink Module 6 (M6) Verification Suite');
  console.log('======================================================\n');

  let mongod = null;
  let server = null;
  const TEST_PORT = 5006;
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

    // -------------------------------------------------------------
    // Setup Test Users
    // -------------------------------------------------------------
    const victimRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Victim Citizen',
        email: 'victim.m6@lifelink.org',
        password: 'Password123!',
        role: 'victim',
        phone: '+15551230001'
      }
    });
    const victimToken = victimRes.body.data.token;
    const victimId = victimRes.body.data.user._id;

    const volRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Priya Logistics Volunteer',
        email: 'priya.vol6@lifelink.org',
        password: 'Password123!',
        role: 'volunteer',
        phone: '+15551230002'
      }
    });
    const volToken = volRes.body.data.token;
    const volId = volRes.body.data.user._id;

    const ngoRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Red Cross Operations',
        email: 'ops.ngo6@lifelink.org',
        password: 'Password123!',
        role: 'ngo',
        organization: 'Global Red Cross',
        phone: '+15551230003'
      }
    });
    const ngoToken = ngoRes.body.data.token;

    const hospRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'City General Hospital',
        email: 'general.hosp6@lifelink.org',
        password: 'Password123!',
        role: 'hospital',
        organization: 'City Healthcare',
        phone: '+15551230004'
      }
    });
    const hospToken = hospRes.body.data.token;

    const adminRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      headers: { 'x-admin-key': process.env.ADMIN_PROVISION_KEY },
      body: {
        name: 'Admin Coordinator',
        email: 'admin.m6@lifelink.org',
        password: 'Password123!',
        role: 'admin',
        phone: '+15551230005'
      }
    });
    const adminToken = adminRes.body.data.token;

    // Create an Emergency and Relief Request for allocation tests
    const emergRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/emergencies',
      headers: { Authorization: `Bearer ${victimToken}` },
      body: {
        title: 'Flash Flood in Sector 4',
        description: 'Residents stranded on rooftops needing rations and first aid',
        emergencyType: 'trapped',
        severity: 'critical',
        address: 'Sector 4 Riverbank, Coastal Town',
        location: {
          coordinates: [72.8777, 19.0760] // Mumbai coordinates
        },
        contactPhone: '+15551230001'
      }
    });
    const emergencyId = emergRes.body.data.emergency._id;

    // Verify emergency
    await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/emergencies/${emergencyId}/status`,
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        status: 'verified',
        priority: 'P1_URGENT',
        notes: 'Emergency confirmed by ground scouts'
      }
    });

    // Create Relief Request by NGO
    const reliefReqRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-requests',
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        emergencyId: emergencyId,
        title: 'Urgent Drinking Water and Medical Packs',
        description: 'Need clean drinking water and surgical kits',
        assistanceType: 'water',
        requestedItems: [
          { name: 'Bottled Water Packets', category: 'water', quantity: 100, unit: 'packets' },
          { name: 'Surgical Trauma Kits', category: 'medical', quantity: 10, unit: 'kits' }
        ]
      }
    });
    const reliefRequestId = reliefReqRes.body.data.reliefRequest._id;

    // -------------------------------------------------------------
    // SECTION 1: Relief Center Creation & Validation
    // -------------------------------------------------------------

    // Test 1: NGO can create a relief center
    const center1Res = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-centers',
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        name: 'Metro Stadium Relief Camp',
        description: 'Primary shelter and food distribution depot',
        centerType: 'shelter',
        address: '100 Stadium Road, Metro City',
        location: {
          type: 'Point',
          coordinates: [72.8750, 19.0720]
        },
        capacity: 500,
        currentOccupancy: 50,
        contactPhone: '+15559876543',
        operatingHours: '24/7',
        facilities: ['medical_station', 'food_kitchen', 'potable_water', 'generators']
      }
    });

    const center1 = center1Res.body.data?.center;
    const center1Id = center1?._id;

    assert(
      center1Res.statusCode === 201 &&
      center1?.name === 'Metro Stadium Relief Camp' &&
      center1?.capacity === 500 &&
      center1?.currentOccupancy === 50 &&
      center1?.availableCapacity === 450 &&
      center1?.status === 'active',
      'Test 1: NGO can create relief center with capacity auto-computed (HTTP 201)',
      JSON.stringify(center1Res.body)
    );

    // Test 2: Victim role is forbidden from creating relief centers
    const victimCenterRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-centers',
      headers: { Authorization: `Bearer ${victimToken}` },
      body: {
        name: 'Victim Backyard Shelter',
        centerType: 'shelter',
        address: 'Some Address',
        location: { type: 'Point', coordinates: [72.88, 19.08] },
        capacity: 50
      }
    });

    assert(
      victimCenterRes.statusCode === 403,
      'Test 2: Victim is forbidden from creating relief centers (HTTP 403)',
      JSON.stringify(victimCenterRes.body)
    );

    // Test 3: Validation failure for invalid coordinates or negative capacity
    const invalidCenterRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-centers',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'AB', // too short
        centerType: 'invalid_type',
        address: '',
        location: { type: 'Point', coordinates: [999, 999] }, // invalid coordinates
        capacity: -10
      }
    });

    assert(
      invalidCenterRes.statusCode === 400 &&
      (invalidCenterRes.body.error?.code === 'VALIDATION_ERROR' || invalidCenterRes.body.code === 'VALIDATION_ERROR'),
      'Test 3: Relief center creation rejects invalid fields (HTTP 400)',
      JSON.stringify(invalidCenterRes.body)
    );

    // Test 4: Admin creates a second relief center (Warehouse)
    const center2Res = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/relief-centers',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'North Logistics Warehouse',
        description: 'Central regional supply storage warehouse',
        centerType: 'warehouse',
        address: '45 Industrial Park, North Zone',
        location: {
          type: 'Point',
          coordinates: [72.9000, 19.1000]
        },
        capacity: 200,
        currentOccupancy: 0
      }
    });
    const center2Id = center2Res.body.data?.center?._id;

    assert(
      center2Res.statusCode === 201 && center2Id,
      'Test 4: Admin can register warehouse relief center (HTTP 201)',
      JSON.stringify(center2Res.body)
    );

    // -------------------------------------------------------------
    // SECTION 2: Relief Center Retrieval, Query & Proximity
    // -------------------------------------------------------------

    // Test 5: List relief centers with pagination
    const listCentersRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/relief-centers?page=1&limit=10',
      headers: { Authorization: `Bearer ${ngoToken}` }
    });

    assert(
      listCentersRes.statusCode === 200 &&
      Array.isArray(listCentersRes.body.data?.centers) &&
      listCentersRes.body.data.centers.length >= 2 &&
      listCentersRes.body.data?.meta?.total >= 2,
      'Test 5: List relief centers returns paginated list (HTTP 200)',
      JSON.stringify(listCentersRes.body)
    );

    // Test 6: Get relief center details by ID
    const getCenterRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/relief-centers/${center1Id}`,
      headers: { Authorization: `Bearer ${volToken}` }
    });

    assert(
      getCenterRes.statusCode === 200 &&
      getCenterRes.body.data?.center?.name === 'Metro Stadium Relief Camp' &&
      Array.isArray(getCenterRes.body.data?.center?.housedResources),
      'Test 6: Get relief center by ID includes housedResources array (HTTP 200)',
      JSON.stringify(getCenterRes.body)
    );

    // Test 7: Proximity query for relief centers ($nearSphere)
    const nearbyCentersRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/relief-centers/nearby?longitude=72.8755&latitude=19.0725&radius=10000`,
      headers: { Authorization: `Bearer ${victimToken}` }
    });

    assert(
      nearbyCentersRes.statusCode === 200 &&
      Array.isArray(nearbyCentersRes.body.data?.centers) &&
      nearbyCentersRes.body.data.centers.length > 0 &&
      typeof nearbyCentersRes.body.data.centers[0].distanceKm === 'number',
      'Test 7: Proximity query finds nearby relief centers with spherical distance in km (HTTP 200)',
      JSON.stringify(nearbyCentersRes.body)
    );

    // -------------------------------------------------------------
    // SECTION 3: Relief Center Capacity Tracking & Invariants
    // -------------------------------------------------------------

    // Test 8: Update occupancy and available capacity
    const updateCapRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-centers/${center1Id}/capacity`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        currentOccupancy: 200
      }
    });

    assert(
      updateCapRes.statusCode === 200 &&
      updateCapRes.body.data?.center?.currentOccupancy === 200 &&
      updateCapRes.body.data?.center?.availableCapacity === 300,
      'Test 8: Capacity update recalibrates available capacity (HTTP 200)',
      JSON.stringify(updateCapRes.body)
    );

    // Test 9: Invariant check - occupancy cannot exceed capacity
    const invalidCapRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-centers/${center1Id}/capacity`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        currentOccupancy: 600 // exceeds 500 capacity
      }
    });

    assert(
      invalidCapRes.statusCode === 400 &&
      (invalidCapRes.body.error?.code === 'OCCUPANCY_EXCEEDS_CAPACITY' || invalidCapRes.body.code === 'OCCUPANCY_EXCEEDS_CAPACITY'),
      'Test 9: Invariant check prevents occupancy from exceeding capacity (HTTP 400)',
      JSON.stringify(invalidCapRes.body)
    );

    // Test 10: Auto-transition to FULL status when currentOccupancy reaches capacity
    const fullCapRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-centers/${center1Id}/capacity`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        currentOccupancy: 500
      }
    });

    assert(
      fullCapRes.statusCode === 200 &&
      fullCapRes.body.data?.center?.availableCapacity === 0 &&
      fullCapRes.body.data?.center?.status === 'full',
      'Test 10: Center automatically marks status as "full" at maximum occupancy (HTTP 200)',
      JSON.stringify(fullCapRes.body)
    );

    // Restore center1 to active occupancy
    await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/relief-centers/${center1Id}/capacity`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: { currentOccupancy: 150 }
    });

    // -------------------------------------------------------------
    // SECTION 4: Resource Creation & Inventory Management
    // -------------------------------------------------------------

    // Test 11: NGO registers a resource inventory item
    const res1Res = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/resources',
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        name: 'Bottled Mineral Water 1L',
        description: 'Clean drinking water crates',
        category: 'water',
        quantity: 500,
        unit: 'bottles',
        minimumStockLevel: 50,
        condition: 'new',
        source: 'UNICEF Relief Shipment',
        reliefCenter: center1Id,
        location: {
          type: 'Point',
          coordinates: [72.8750, 19.0720]
        }
      }
    });

    const res1 = res1Res.body.data?.resource;
    const res1Id = res1?._id;

    assert(
      res1Res.statusCode === 201 &&
      res1?.name === 'Bottled Mineral Water 1L' &&
      res1?.quantity === 500 &&
      res1?.availableQuantity === 500 &&
      res1?.reservedQuantity === 0 &&
      res1?.isAvailable === true &&
      res1?.transactionHistory?.length === 1 &&
      res1?.transactionHistory[0].operation === 'stock_added',
      'Test 11: NGO registers resource with availableQuantity=quantity and transaction logged (HTTP 201)',
      JSON.stringify(res1Res.body)
    );

    // Test 12: Hospital registers medical trauma kits
    const res2Res = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/resources',
      headers: { Authorization: `Bearer ${hospToken}` },
      body: {
        name: 'First Response Surgical Kits',
        description: 'Sterilized trauma bandages and suture sets',
        category: 'medical_equipment',
        quantity: 50,
        unit: 'kits',
        minimumStockLevel: 10,
        condition: 'new',
        source: 'City Hospital Reserve',
        reliefCenter: center2Id,
        location: {
          type: 'Point',
          coordinates: [72.9000, 19.1000]
        }
      }
    });
    const res2Id = res2Res.body.data?.resource?._id;

    assert(
      res2Res.statusCode === 201 && res2Id,
      'Test 12: Hospital can register medical supplies resource (HTTP 201)',
      JSON.stringify(res2Res.body)
    );

    // Test 13: Victim cannot register resources (RBAC)
    const victimResCreate = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/resources',
      headers: { Authorization: `Bearer ${victimToken}` },
      body: {
        name: 'Victim Blanket',
        category: 'clothing',
        quantity: 5,
        unit: 'units'
      }
    });

    assert(
      victimResCreate.statusCode === 403,
      'Test 13: Victim role is forbidden from registering inventory resources (HTTP 403)',
      JSON.stringify(victimResCreate.body)
    );

    // Test 14: Validation rejects negative quantity or invalid category
    const invalidResourceRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/resources',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'Invalid Item',
        category: 'spaceships', // invalid category
        quantity: -10,
        unit: ''
      }
    });

    assert(
      invalidResourceRes.statusCode === 400 &&
      (invalidResourceRes.body.error?.code === 'VALIDATION_ERROR' || invalidResourceRes.body.code === 'VALIDATION_ERROR'),
      'Test 14: Resource validation rejects invalid category and negative quantity (HTTP 400)',
      JSON.stringify(invalidResourceRes.body)
    );

    // -------------------------------------------------------------
    // SECTION 5: Resource Listing, Search & Proximity
    // -------------------------------------------------------------

    // Test 15: List resources with category filter
    const listRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/resources?category=water',
      headers: { Authorization: `Bearer ${volToken}` }
    });

    assert(
      listRes.statusCode === 200 &&
      Array.isArray(listRes.body.data?.resources) &&
      listRes.body.data.resources.length >= 1 &&
      listRes.body.data.resources[0].category === 'water',
      'Test 15: List resources filtered by category (HTTP 200)',
      JSON.stringify(listRes.body)
    );

    // Test 16: Proximity query for resources
    const nearbyRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/resources/nearby?longitude=72.8755&latitude=19.0725&radius=15000`,
      headers: { Authorization: `Bearer ${victimToken}` }
    });

    assert(
      nearbyRes.statusCode === 200 &&
      Array.isArray(nearbyRes.body.data?.resources) &&
      nearbyRes.body.data.resources.length > 0 &&
      typeof nearbyRes.body.data.resources[0].distanceKm === 'number',
      'Test 16: Proximity query finds nearby resources with spherical distance (HTTP 200)',
      JSON.stringify(nearbyRes.body)
    );

    // Test 17: Get single resource by ID with transaction history
    const getSingleRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/resources/${res1Id}`,
      headers: { Authorization: `Bearer ${volToken}` }
    });

    assert(
      getSingleRes.statusCode === 200 &&
      getSingleRes.body.data?.resource?.name === 'Bottled Mineral Water 1L' &&
      Array.isArray(getSingleRes.body.data?.resource?.transactionHistory) &&
      getSingleRes.body.data?.resource?.transactionHistory.length >= 1,
      'Test 17: Get resource by ID includes audit transactionHistory (HTTP 200)',
      JSON.stringify(getSingleRes.body)
    );

    // -------------------------------------------------------------
    // SECTION 6: Safe Atomic Inventory Stock Operations
    // -------------------------------------------------------------

    // Test 18: Stock Added operation
    const addStockRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/resources/${res1Id}/stock`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        operation: 'stock_added',
        quantity: 100,
        notes: 'Additional shipment arrived from port'
      }
    });

    assert(
      addStockRes.statusCode === 200 &&
      addStockRes.body.data?.resource?.quantity === 600 &&
      addStockRes.body.data?.resource?.availableQuantity === 600,
      'Test 18: Stock added increases total and available quantity (HTTP 200)',
      JSON.stringify(addStockRes.body)
    );

    // Test 19: Stock Reserved operation
    const reserveStockRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/resources/${res1Id}/stock`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        operation: 'stock_reserved',
        quantity: 50,
        notes: 'Earmarked for Sector 4 convoy'
      }
    });

    assert(
      reserveStockRes.statusCode === 200 &&
      reserveStockRes.body.data?.resource?.quantity === 600 &&
      reserveStockRes.body.data?.resource?.availableQuantity === 550 &&
      reserveStockRes.body.data?.resource?.reservedQuantity === 50,
      'Test 19: Stock reserved shifts available to reserved without altering total (HTTP 200)',
      JSON.stringify(reserveStockRes.body)
    );

    // Test 20: Invariant check - Prevent over-reservation
    const overReserveRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/resources/${res1Id}/stock`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        operation: 'stock_reserved',
        quantity: 900 // available is 550
      }
    });

    assert(
      overReserveRes.statusCode === 400 &&
      (overReserveRes.body.error?.code === 'INSUFFICIENT_STOCK' || overReserveRes.body.code === 'INSUFFICIENT_STOCK'),
      'Test 20: Over-reservation is rejected with INSUFFICIENT_STOCK (HTTP 400)',
      JSON.stringify(overReserveRes.body)
    );

    // Test 21: Reservation Released operation
    const releaseRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/resources/${res1Id}/stock`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        operation: 'reservation_released',
        quantity: 20,
        notes: 'Convoy scaled down, releasing 20 bottles'
      }
    });

    assert(
      releaseRes.statusCode === 200 &&
      releaseRes.body.data?.resource?.reservedQuantity === 30 &&
      releaseRes.body.data?.resource?.availableQuantity === 570,
      'Test 21: Releasing reservation restores available quantity (HTTP 200)',
      JSON.stringify(releaseRes.body)
    );

    // Test 22: Invariant check - Cannot release more than currently reserved
    const overReleaseRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/resources/${res1Id}/stock`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        operation: 'reservation_released',
        quantity: 100 // only 30 is reserved
      }
    });

    assert(
      overReleaseRes.statusCode === 400 &&
      (overReleaseRes.body.error?.code === 'INVALID_RELEASE_QUANTITY' || overReleaseRes.body.code === 'INVALID_RELEASE_QUANTITY'),
      'Test 22: Cannot release more stock than currently reserved (HTTP 400)',
      JSON.stringify(overReleaseRes.body)
    );

    // -------------------------------------------------------------
    // SECTION 7: Resource Allocation Lifecycle (Request ↔ Resource ↔ Volunteer)
    // -------------------------------------------------------------

    // Test 23: Allocate resource to relief request
    const allocateRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/resources/allocate',
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        resourceId: res1Id,
        reliefRequestId: reliefRequestId,
        quantity: 100,
        reliefCenterId: center1Id,
        volunteerUserId: volId,
        notes: 'Dispatched for Sector 4 Flood victims'
      }
    });

    const alloc = allocateRes.body.data?.allocation;
    const allocId = alloc?._id;

    assert(
      allocateRes.statusCode === 201 &&
      alloc?.quantity === 100 &&
      alloc?.status === 'reserved' &&
      alloc?.resource?._id?.toString() === res1Id.toString(),
      'Test 23: Resource allocation creates record and reserves stock (HTTP 201)',
      JSON.stringify(allocateRes.body)
    );

    // Test 24: Get allocations by Relief Request ID
    const getAllocsRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/resources/allocations/request/${reliefRequestId}`,
      headers: { Authorization: `Bearer ${volToken}` }
    });

    assert(
      getAllocsRes.statusCode === 200 &&
      Array.isArray(getAllocsRes.body.data?.allocations) &&
      getAllocsRes.body.data.allocations.length >= 1,
      'Test 24: Retrieve allocations for a relief request (HTTP 200)',
      JSON.stringify(getAllocsRes.body)
    );

    // Test 25: Assigned volunteer updates status to 'dispatched'
    const dispatchRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/resources/allocations/${allocId}/status`,
      headers: { Authorization: `Bearer ${volToken}` },
      body: {
        status: 'dispatched',
        notes: 'Loaded on truck, en route to Sector 4'
      }
    });

    assert(
      dispatchRes.statusCode === 200 &&
      dispatchRes.body.data?.allocation?.status === 'dispatched',
      'Test 25: Assigned volunteer updates allocation status to dispatched (HTTP 200)',
      JSON.stringify(dispatchRes.body)
    );

    // Test 26: Volunteer delivers allocation -> stock distributed & deducted permanently
    const deliverRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/resources/allocations/${allocId}/status`,
      headers: { Authorization: `Bearer ${volToken}` },
      body: {
        status: 'delivered',
        notes: 'Handed over to community hall coordinators'
      }
    });

    // Check resource stock after delivery
    const checkDeliveredRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/resources/${res1Id}`,
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    const deliveredResource = checkDeliveredRes.body.data?.resource;

    assert(
      deliverRes.statusCode === 200 &&
      deliverRes.body.data?.allocation?.status === 'delivered' &&
      deliveredResource?.quantity === 500, // was 600, 100 delivered
      'Test 26: Delivered allocation updates status and permanently distributes stock (HTTP 200)',
      JSON.stringify(deliverRes.body)
    );

    // Test 27: Allocation cancellation releases reserved stock back to inventory
    // First create a second allocation of 30 units
    const alloc2Res = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/resources/allocate',
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        resourceId: res1Id,
        reliefRequestId: reliefRequestId,
        quantity: 30,
        notes: 'Secondary allocation'
      }
    });
    const alloc2Id = alloc2Res.body.data?.allocation?._id;

    // Check available quantity before cancel
    const beforeCancelRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/resources/${res1Id}`,
      headers: { Authorization: `Bearer ${ngoToken}` }
    });
    const availBeforeCancel = beforeCancelRes.body.data.resource.availableQuantity;

    // Cancel alloc2
    const cancelRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/resources/allocations/${alloc2Id}/status`,
      headers: { Authorization: `Bearer ${ngoToken}` },
      body: {
        status: 'cancelled',
        notes: 'Cancelled due to alternate supplies found'
      }
    });

    // Check available quantity after cancel
    const afterCancelRes = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: `/api/v1/resources/${res1Id}`,
      headers: { Authorization: `Bearer ${ngoToken}` }
    });
    const availAfterCancel = afterCancelRes.body.data.resource.availableQuantity;

    assert(
      cancelRes.statusCode === 200 &&
      cancelRes.body.data?.allocation?.status === 'cancelled' &&
      availAfterCancel === availBeforeCancel + 30,
      'Test 27: Cancelling allocation safely releases reserved stock back to availableQuantity (HTTP 200)',
      JSON.stringify(cancelRes.body)
    );

    // -------------------------------------------------------------
    // SECTION 8: Resource and Relief Center Deactivation
    // -------------------------------------------------------------

    // Test 28: Soft delete / deactivate a resource
    const deleteRes = await makeRequest(TEST_PORT, {
      method: 'DELETE',
      path: `/api/v1/resources/${res2Id}`,
      headers: { Authorization: `Bearer ${hospToken}` }
    });

    assert(
      deleteRes.statusCode === 200 &&
      deleteRes.body.data?.deactivated === true,
      'Test 28: Creator can deactivate resource item (HTTP 200)',
      JSON.stringify(deleteRes.body)
    );

    // Test 29: Soft delete / deactivate relief center
    const deleteCenterRes = await makeRequest(TEST_PORT, {
      method: 'DELETE',
      path: `/api/v1/relief-centers/${center2Id}`,
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert(
      deleteCenterRes.statusCode === 200 &&
      deleteCenterRes.body.data?.deactivated === true,
      'Test 29: Admin can deactivate relief center (HTTP 200)',
      JSON.stringify(deleteCenterRes.body)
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

    if (passCount === testCount && testCount >= 28) {
      console.log('ALL M6 BACKEND TESTS PASSED SUCCESSFULLY!\n');
      process.exit(0);
    } else {
      console.error('SOME M6 TESTS FAILED!\n');
      process.exit(1);
    }
  }
};

runResourceTests();
