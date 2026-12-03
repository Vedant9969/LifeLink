require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const ioClient = require('socket.io-client');
const app = require('./src/app');
const { initSocket } = require('./src/config/socket');
const { 
  SOCKET_EVENTS, 
  NOTIFICATION_TYPE, 
  NOTIFICATION_SEVERITY, 
  ROLES, 
  EMERGENCY_STATUS,
  RELIEF_REQUEST_STATUS 
} = require('./src/constants');
const Notification = require('./src/modules/notification/notification.model');
const notificationService = require('./src/modules/notification/notification.service');
const emergencyService = require('./src/modules/emergency/emergency.service');
const reliefRequestService = require('./src/modules/relief/reliefRequest.service');
const resourceService = require('./src/modules/resource/resource.service');
const reliefCenterService = require('./src/modules/reliefCenter/reliefCenter.service');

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

const runRealtimeTests = async () => {
  console.log('======================================================');
  console.log(' Starting LifeLink Module 7 (M7) Verification Suite');
  console.log(' Real-Time Coordination & Notification Engine');
  console.log('======================================================\n');

  let mongod = null;
  let httpServer = null;
  let ioServer = null;
  const TEST_PORT = 5007;
  let testCount = 0;
  let passCount = 0;
  const activeSockets = [];

  const assert = (condition, testName, details = '') => {
    testCount++;
    if (condition) {
      passCount++;
      console.log(`✓ [PASS ${testCount}] ${testName}`);
    } else {
      console.error(`✗ [FAIL ${testCount}] ${testName} - ${details}`);
    }
  };

  const createTestClient = (token = null) => {
    const options = {
      transports: ['websocket'],
      reconnection: false,
      forceNew: true,
      timeout: 4000
    };
    if (token) {
      options.auth = { token };
    }
    const client = ioClient(`http://127.0.0.1:${TEST_PORT}`, options);
    activeSockets.push(client);
    return client;
  };

  try {
    console.log('[Setup] Starting In-Memory MongoDB instance...');
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();

    await mongoose.connect(uri);
    console.log('[Setup] In-Memory MongoDB connected successfully.');

    // Initialize HTTP server and Socket.IO engine
    httpServer = http.createServer(app);
    ioServer = initSocket(httpServer);
    app.set('io', ioServer);

    await new Promise((resolve) => {
      httpServer.listen(TEST_PORT, () => {
        console.log(`[Setup] LifeLink Test Server with Socket.IO listening on port ${TEST_PORT}.\n`);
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
        name: 'System Admin',
        email: 'admin.m7@lifelink.org',
        password: 'Password123!',
        role: 'admin',
        phone: '+15550000001'
      }
    });
    const adminToken = adminRes.body.data.token;
    const adminId = adminRes.body.data.user._id;

    const ngoRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Red Cross NGO',
        email: 'ngo.m7@lifelink.org',
        password: 'Password123!',
        role: 'ngo',
        phone: '+15550000002',
        organization: 'Red Cross'
      }
    });
    const ngoToken = ngoRes.body.data.token;
    const ngoId = ngoRes.body.data.user._id;

    const volRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Rescue Volunteer',
        email: 'volunteer.m7@lifelink.org',
        password: 'Password123!',
        role: 'volunteer',
        phone: '+15550000003'
      }
    });
    const volToken = volRes.body.data.token;
    const volId = volRes.body.data.user._id;

    const victimRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/auth/register',
      body: {
        name: 'Victim Citizen',
        email: 'victim.m7@lifelink.org',
        password: 'Password123!',
        role: 'victim',
        phone: '+15550000004'
      }
    });
    const victimToken = victimRes.body.data.token;
    const victimId = victimRes.body.data.user._id;

    // =============================================================
    // TEST 1: Socket connection with valid JWT succeeds
    // =============================================================
    const adminSocket = createTestClient(adminToken);
    const adminConnected = await new Promise((resolve) => {
      adminSocket.on('connect', () => resolve(true));
      adminSocket.on('connect_error', () => resolve(false));
    });
    assert(adminConnected === true, 'Socket connection with valid JWT successfully establishes connection');

    // =============================================================
    // TEST 2: Socket connection with invalid JWT is rejected
    // =============================================================
    const badSocket = createTestClient('invalid.jwt.token');
    const badConnError = await new Promise((resolve) => {
      badSocket.on('connect_error', (err) => resolve(err.message));
      badSocket.on('connect', () => resolve(null));
    });
    assert(badConnError && badConnError.includes('Authentication error'), 'Socket connection with invalid JWT is rejected with authentication error');

    // =============================================================
    // TEST 3: Unauthenticated guest connection connects to public room
    // =============================================================
    const guestSocket = createTestClient(null);
    const guestConnected = await new Promise((resolve) => {
      guestSocket.on('connect', () => resolve(true));
      guestSocket.on('connect_error', () => resolve(false));
    });
    assert(guestConnected === true, 'Unauthenticated guest socket connects cleanly for public emergency broadcasts');

    // =============================================================
    // TEST 4: Victim socket connects and joins user private room
    // =============================================================
    const victimSocket = createTestClient(victimToken);
    const victimConnected = await new Promise((resolve) => {
      victimSocket.on('connect', () => resolve(true));
      victimSocket.on('connect_error', () => resolve(false));
    });
    assert(victimConnected === true, 'Victim user connects with authenticated socket');

    // =============================================================
    // TEST 5: Volunteer socket connects with authenticated session
    // =============================================================
    const volSocket = createTestClient(volToken);
    const volConnected = await new Promise((resolve) => {
      volSocket.on('connect', () => resolve(true));
      volSocket.on('connect_error', () => resolve(false));
    });
    assert(volConnected === true, 'Volunteer user connects with authenticated socket');

    // =============================================================
    // TEST 6: Non-admin client cannot join admin_room (permission guard)
    // =============================================================
    victimSocket.emit(SOCKET_EVENTS.JOIN_ROOM, 'admin_room');
    const adminRoomError = await new Promise((resolve) => {
      victimSocket.once('error', (err) => resolve(err.message));
      setTimeout(() => resolve(null), 1000);
    });
    assert(adminRoomError && adminRoomError.includes('Admin authorization required'), 'Non-admin socket is blocked from joining admin_room');

    // =============================================================
    // TEST 7: Non-coordinator client cannot join coordinator_room
    // =============================================================
    victimSocket.emit(SOCKET_EVENTS.JOIN_ROOM, 'coordinator_room');
    const coordRoomError = await new Promise((resolve) => {
      victimSocket.once('error', (err) => resolve(err.message));
      setTimeout(() => resolve(null), 1000);
    });
    assert(coordRoomError && coordRoomError.includes('Coordinator authorization required'), 'Victim client is blocked from joining coordinator_room');

    // =============================================================
    // TEST 8: Client cannot impersonate another user private room
    // =============================================================
    victimSocket.emit(SOCKET_EVENTS.JOIN_ROOM, `user_${adminId}`);
    const impersonateError = await new Promise((resolve) => {
      victimSocket.once('error', (err) => resolve(err.message));
      setTimeout(() => resolve(null), 1000);
    });
    assert(impersonateError && impersonateError.includes('Cannot join another user private room'), 'Socket cannot impersonate another user private mailbox room');

    // =============================================================
    // TEST 9: Client receives room_joined event when joining valid room
    // =============================================================
    adminSocket.emit(SOCKET_EVENTS.JOIN_ROOM, 'admin_room');
    const joinConfirmation = await new Promise((resolve) => {
      adminSocket.once('room_joined', (data) => resolve(data));
      setTimeout(() => resolve(null), 1000);
    });
    assert(joinConfirmation && joinConfirmation.room === 'admin_room', 'Authorized client receives room_joined confirmation');

    // =============================================================
    // TEST 10: REST GET /api/v1/notifications requires authentication
    // =============================================================
    const unauthNotifs = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/notifications'
    });
    assert(unauthNotifs.statusCode === 401, 'GET /api/v1/notifications returns 401 Unauthorized without Bearer token');

    // =============================================================
    // TEST 11: REST GET /api/v1/notifications returns empty list initially
    // =============================================================
    const emptyNotifs = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/notifications',
      headers: { Authorization: `Bearer ${victimToken}` }
    });
    assert(
      emptyNotifs.statusCode === 200 && 
      Array.isArray(emptyNotifs.body.data.notifications) && 
      emptyNotifs.body.data.notifications.length === 0,
      'GET /api/v1/notifications returns empty list for user with no notifications'
    );

    // =============================================================
    // TEST 12: REST GET /api/v1/notifications/unread-count returns 0 initially
    // =============================================================
    const initialUnread = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/notifications/unread-count',
      headers: { Authorization: `Bearer ${victimToken}` }
    });
    assert(
      initialUnread.statusCode === 200 && initialUnread.body.data.unreadCount === 0,
      'GET /api/v1/notifications/unread-count returns unreadCount = 0 initially'
    );

    // =============================================================
    // TEST 13: Service createNotification persists and delivers via socket
    // =============================================================
    const liveNotifPromise = new Promise((resolve) => {
      victimSocket.once(SOCKET_EVENTS.NOTIFICATION_RECEIVED, (notif) => resolve(notif));
    });

    const createdNotif = await notificationService.createNotification({
      recipient: victimId,
      type: NOTIFICATION_TYPE.EMERGENCY_STATUS_CHANGED,
      title: 'Status Update Test',
      message: 'Your emergency status has changed to under review.',
      severity: NOTIFICATION_SEVERITY.INFO,
      entityType: 'emergency',
      entityId: new mongoose.Types.ObjectId()
    });

    const receivedLiveNotif = await liveNotifPromise;
    assert(
      createdNotif && 
      receivedLiveNotif && 
      receivedLiveNotif.title === 'Status Update Test' &&
      receivedLiveNotif.isRead === false,
      'createNotification persists record and delivers real-time payload to user socket room'
    );

    // =============================================================
    // TEST 14: REST GET /api/v1/notifications returns created notification
    // =============================================================
    const listAfterCreate = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/notifications',
      headers: { Authorization: `Bearer ${victimToken}` }
    });
    assert(
      listAfterCreate.statusCode === 200 &&
      listAfterCreate.body.data.notifications.length === 1 &&
      listAfterCreate.body.data.meta.unreadCount === 1,
      'GET /api/v1/notifications retrieves persisted notification with pagination metadata'
    );
    const notifId = listAfterCreate.body.data.notifications[0]._id;

    // =============================================================
    // TEST 15: REST GET /api/v1/notifications/unread-count returns 1
    // =============================================================
    const unreadAfterCreate = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/notifications/unread-count',
      headers: { Authorization: `Bearer ${victimToken}` }
    });
    assert(
      unreadAfterCreate.statusCode === 200 && unreadAfterCreate.body.data.unreadCount === 1,
      'GET /api/v1/notifications/unread-count increments to 1'
    );

    // =============================================================
    // TEST 16: Recipient isolation - Admin does not see Victim notification
    // =============================================================
    const adminNotifsList = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/notifications',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const containsVictimNotif = adminNotifsList.body.data.notifications.some(
      (n) => n._id === notifId
    );
    assert(
      adminNotifsList.statusCode === 200 && !containsVictimNotif,
      'Notifications are strictly isolated between user recipients'
    );

    // =============================================================
    // TEST 17: User cannot mark another user notification as read (403)
    // =============================================================
    const forbiddenMarkRead = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/notifications/${notifId}/read`,
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      forbiddenMarkRead.statusCode === 403,
      'PATCH /api/v1/notifications/:id/read returns 403 Forbidden for unauthorized user'
    );

    // =============================================================
    // TEST 18: Recipient can mark their notification as read
    // =============================================================
    const markReadRes = await makeRequest(TEST_PORT, {
      method: 'PATCH',
      path: `/api/v1/notifications/${notifId}/read`,
      headers: { Authorization: `Bearer ${victimToken}` }
    });
    assert(
      markReadRes.statusCode === 200 &&
      markReadRes.body.data.notification.isRead === true &&
      markReadRes.body.data.notification.readAt !== null,
      'PATCH /api/v1/notifications/:id/read marks notification as read with timestamp'
    );

    // =============================================================
    // TEST 19: Unread count drops to 0 after marking as read
    // =============================================================
    const unreadAfterRead = await makeRequest(TEST_PORT, {
      method: 'GET',
      path: '/api/v1/notifications/unread-count',
      headers: { Authorization: `Bearer ${victimToken}` }
    });
    assert(
      unreadAfterRead.statusCode === 200 && unreadAfterRead.body.data.unreadCount === 0,
      'Unread count drops to 0 after marking notification as read'
    );

    // =============================================================
    // TEST 20: POST /api/v1/notifications/read-all marks multiple as read
    // =============================================================
    await notificationService.createNotification({
      recipient: victimId,
      type: NOTIFICATION_TYPE.SYSTEM,
      title: 'Batch Notification 1',
      message: 'Test message 1'
    });
    await notificationService.createNotification({
      recipient: victimId,
      type: NOTIFICATION_TYPE.SYSTEM,
      title: 'Batch Notification 2',
      message: 'Test message 2'
    });

    const readAllRes = await makeRequest(TEST_PORT, {
      method: 'POST',
      path: '/api/v1/notifications/read-all',
      headers: { Authorization: `Bearer ${victimToken}` }
    });
    assert(
      readAllRes.statusCode === 200 && readAllRes.body.data.modifiedCount >= 2,
      'POST /api/v1/notifications/read-all marks all unread notifications as read'
    );

    // =============================================================
    // TEST 21: User cannot delete another user notification (403)
    // =============================================================
    const forbiddenDelete = await makeRequest(TEST_PORT, {
      method: 'DELETE',
      path: `/api/v1/notifications/${notifId}`,
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(
      forbiddenDelete.statusCode === 403,
      'DELETE /api/v1/notifications/:id returns 403 when modifying another user notification'
    );

    // =============================================================
    // TEST 22: Recipient can delete their own notification
    // =============================================================
    const deleteRes = await makeRequest(TEST_PORT, {
      method: 'DELETE',
      path: `/api/v1/notifications/${notifId}`,
      headers: { Authorization: `Bearer ${victimToken}` }
    });
    assert(
      deleteRes.statusCode === 200 && deleteRes.body.data.deleted === true,
      'DELETE /api/v1/notifications/:id allows owner to delete their notification'
    );

    // =============================================================
    // TEST 23: Domain Coordination - Critical Emergency notifies coordinators
    // =============================================================
    const coordEmergencyPromise = new Promise((resolve) => {
      adminSocket.once(SOCKET_EVENTS.NOTIFICATION_RECEIVED, (notif) => {
        if (notif.type === NOTIFICATION_TYPE.EMERGENCY_CREATED) {
          resolve(notif);
        }
      });
    });

    const emergency = await emergencyService.createEmergency(
      { _id: victimId, phone: '+15550000004' },
      {
        title: 'Severe Flash Flood in Sector 4',
        description: 'Rapidly rising water trapped residents in residential district.',
        emergencyType: 'trapped',
        severity: 'critical',
        address: 'Sector 4 Riverfront, Metro District',
        location: { coordinates: [77.2090, 28.6139] }
      }
    );

    const receivedEmergencyNotif = await Promise.race([
      coordEmergencyPromise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout waiting for coordinator emergency notification')), 3000))
    ]);
    assert(
      emergency && 
      receivedEmergencyNotif && 
      receivedEmergencyNotif.severity === NOTIFICATION_SEVERITY.CRITICAL,
      'Critical emergency reporting automatically generates critical alert notification for coordinators'
    );

    // =============================================================
    // TEST 24: Domain Coordination - Volunteer Assignment notifies volunteer
    // =============================================================
    // Verify emergency first
    await emergencyService.updateEmergencyStatus(emergency._id, { _id: adminId, role: ROLES.ADMIN, name: 'Admin' }, {
      status: EMERGENCY_STATUS.VERIFIED
    });

    // Create Relief Request
    const reliefReq = await reliefRequestService.createReliefRequest(
      { _id: adminId, role: ROLES.ADMIN },
      {
        emergencyId: emergency._id,
        title: 'Urgent Boat Evacuation Needed',
        description: 'Deploy evacuation boats for flooded residents.',
        priority: 'P1_URGENT',
        assistanceType: 'evacuation'
      }
    );

    // Create Volunteer Profile for volId
    const VolunteerProfile = require('./src/modules/volunteer/volunteer.model');
    await VolunteerProfile.create({
      userId: volId,
      skills: [{ name: 'First Aid', category: 'first_aid', proficiency: 'expert' }],
      availabilityStatus: 'available',
      location: { type: 'Point', coordinates: [77.2090, 28.6139] },
      assignedTasks: [],
      deploymentHistory: []
    });

    const volMissionPromise = new Promise((resolve) => {
      volSocket.once(SOCKET_EVENTS.NOTIFICATION_RECEIVED, (notif) => {
        if (notif.type === NOTIFICATION_TYPE.VOLUNTEER_ASSIGNED) {
          resolve(notif);
        }
      });
    });

    await reliefRequestService.assignVolunteer(
      reliefReq._id,
      volId,
      { _id: adminId, role: ROLES.ADMIN, name: 'System Admin' }
    );

    const receivedVolNotif = await Promise.race([
      volMissionPromise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout waiting for volunteer mission notification')), 3000))
    ]);
    assert(
      receivedVolNotif && 
      receivedVolNotif.type === NOTIFICATION_TYPE.VOLUNTEER_ASSIGNED,
      'Assigning volunteer to relief mission pushes real-time mission notification to volunteer private room'
    );

    // =============================================================
    // TEST 25: Domain Coordination - Resource Low Stock notifies coordinators
    // =============================================================
    const lowStockPromise = new Promise((resolve) => {
      adminSocket.once(SOCKET_EVENTS.NOTIFICATION_RECEIVED, (notif) => {
        if (notif.type === NOTIFICATION_TYPE.RESOURCE_STOCK_WARNING) {
          resolve(notif);
        }
      });
    });

    const resource = await resourceService.createResource(
      { _id: adminId, role: ROLES.ADMIN },
      {
        name: 'Emergency Drinking Water Packets',
        category: 'water',
        quantity: 100,
        unit: 'liters',
        minimumStockLevel: 50,
        location: { coordinates: [77.2090, 28.6139] }
      }
    );

    // Dispatch stock down to 20 units (below minimum 50)
    await resourceService.updateStock(
      resource._id,
      { _id: adminId, role: ROLES.ADMIN },
      {
        operation: 'stock_distributed',
        quantity: 80,
        notes: 'Emergency distribution to flood evacuees'
      }
    );

    const receivedLowStockNotif = await Promise.race([
      lowStockPromise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout waiting for low stock notification')), 3000))
    ]);
    assert(
      receivedLowStockNotif && 
      receivedLowStockNotif.severity === NOTIFICATION_SEVERITY.WARNING,
      'Resource stock falling below threshold generates warning notification for coordinators'
    );

    // =============================================================
    // TEST 26: Domain Coordination - Relief Center at Full Capacity Alert
    // =============================================================
    const capacityAlertPromise = new Promise((resolve) => {
      adminSocket.once(SOCKET_EVENTS.NOTIFICATION_RECEIVED, (notif) => {
        if (notif.type === NOTIFICATION_TYPE.RELIEF_CENTER_CAPACITY_WARNING) {
          resolve(notif);
        }
      });
    });

    const reliefCenter = await reliefCenterService.createReliefCenter(
      { _id: adminId, role: ROLES.ADMIN },
      {
        name: 'Metro Evacuation Shelter 1',
        centerType: 'shelter',
        address: 'Sector 4 Shelter Building, Metro District',
        capacity: 100,
        currentOccupancy: 80,
        location: { coordinates: [77.2090, 28.6139] }
      }
    );

    // Update occupancy to 100 (full capacity)
    await reliefCenterService.updateCapacity(
      reliefCenter._id,
      { _id: adminId, role: ROLES.ADMIN },
      { currentOccupancy: 100 }
    );

    const receivedCapacityNotif = await Promise.race([
      capacityAlertPromise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout waiting for capacity warning notification')), 3000))
    ]);
    assert(
      receivedCapacityNotif && 
      receivedCapacityNotif.type === NOTIFICATION_TYPE.RELIEF_CENTER_CAPACITY_WARNING,
      'Relief center reaching full capacity generates capacity warning notification for coordinators'
    );

  } catch (error) {
    console.error('Fatal test error:', error);
  } finally {
    // Disconnect active socket clients
    activeSockets.forEach((s) => {
      try { s.disconnect(); } catch (e) { /* ignore */ }
    });

    if (ioServer) {
      try {
        await new Promise((res) => ioServer.close(res));
        console.log('[Teardown] Socket.IO server closed.');
      } catch (e) { /* ignore */ }
    }

    if (httpServer) {
      await new Promise((res) => httpServer.close(res));
      console.log('[Teardown] HTTP test server stopped.');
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

    if (passCount === testCount && testCount >= 25) {
      console.log('ALL M7 BACKEND TESTS PASSED SUCCESSFULLY!\n');
      process.exit(0);
    } else {
      console.error('SOME M7 TESTS FAILED!\n');
      process.exit(1);
    }
  }
};

runRealtimeTests();
