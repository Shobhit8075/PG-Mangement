const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const PG = require('../models/PG');
const Room = require('../models/Room');
const Bed = require('../models/Bed');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const { app } = require('../index');

const startTestServer = async (t) => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  t.after(() => new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))));
  return `http://127.0.0.1:${server.address().port}`;
};

test('Manage PG endpoints enforce auth, generate slugs, and compute PG-wise stats independently', async (t) => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';
  const adminId = new mongoose.Types.ObjectId().toString();
  const pg1Id = new mongoose.Types.ObjectId();
  const pg2Id = new mongoose.Types.ObjectId();
  const token = jwt.sign({ id: adminId, role: 'admin' }, process.env.JWT_SECRET);

  const orig = {
    adminFindById: Admin.findById,
    pgFind: PG.find,
    pgCreate: PG.create,
    roomAgg: Room.aggregate,
    bedAgg: Bed.aggregate,
  };

  Admin.findById = async () => ({
    _id: adminId,
    name: 'Sunrise Owner',
    phone: '9876543210',
    isActive: true,
  });

  PG.find = () => ({
    sort: async () => [
      { _id: pg1Id, name: 'Sunrise PG', address: 'Indira Nagar, Lucknow', slug: 'sunrise-pg-a8f21', createdAt: new Date() },
      { _id: pg2Id, name: 'Empty PG', address: 'Gomti Nagar, Lucknow', slug: 'empty-pg-b1c23', createdAt: new Date() },
    ],
  });

  PG.create = async (payload) => ({
    _id: new mongoose.Types.ObjectId(),
    ...payload,
    createdAt: new Date(),
  });

  // PG1 has 3 total rooms, 1 completely vacant room, 6 total beds, 4 available beds.
  // PG2 has 0 rooms/beds.
  Room.aggregate = async () => [{ _id: pg1Id, totalRooms: 3 }];
  Bed.aggregate = async () => [{ _id: pg1Id, totalBeds: 6, availableBeds: 4, availableRooms: 1 }];

  t.after(() => {
    Admin.findById = orig.adminFindById;
    PG.find = orig.pgFind;
    PG.create = orig.pgCreate;
    Room.aggregate = orig.roomAgg;
    Bed.aggregate = orig.bedAgg;
  });

  const baseUrl = await startTestServer(t);

  // Anonymous blocked
  const anonRes = await fetch(`${baseUrl}/api/pgs`);
  assert.equal(anonRes.status, 401);

  // List PGs with independent stats
  const listRes = await fetch(`${baseUrl}/api/pgs`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const listBody = await listRes.json();
  assert.equal(listRes.status, 200);
  assert.equal(listBody.data.pgs.length, 2);
  assert.deepEqual(listBody.data.pgs[0].stats, {
    totalRooms: 3,
    availableRooms: 1,
    totalBeds: 6,
    availableBeds: 4,
  });
  assert.deepEqual(listBody.data.pgs[1].stats, {
    totalRooms: 0,
    availableRooms: 0,
    totalBeds: 0,
    availableBeds: 0,
  });
  assert.equal(listBody.data.pgs[0].owner.phone, '9876543210');

  // Create PG auto-generates slug
  const createRes = await fetch(`${baseUrl}/api/pgs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ name: 'Lotus Residency', address: 'Alambagh, Lucknow' }),
  });
  const createBody = await createRes.json();
  assert.equal(createRes.status, 201);
  assert.match(createBody.data.pg.slug, /^lotus-residency-[a-f0-9]{6}$/);
});

test('Public PG application endpoints work without login and never expose Aadhaar paths', async (t) => {
  const pgId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();

  const orig = {
    pgFindOne: PG.findOne,
    appCreate: Application.create,
    notifCreate: Notification.create,
  };

  PG.findOne = ({ slug }) => ({
    select: () => ({
      lean: async () =>
        slug === 'sunrise-pg-a8f21'
          ? { _id: pgId, adminId, name: 'Sunrise PG', address: 'Indira Nagar, Lucknow', slug }
          : null,
    }),
  });

  Application.create = async (doc) => ({
    _id: new mongoose.Types.ObjectId(),
    ...doc,
    createdAt: new Date(),
  });
  Notification.create = async () => ({});

  t.after(() => {
    PG.findOne = orig.pgFindOne;
    Application.create = orig.appCreate;
    Notification.create = orig.notifCreate;
  });

  const baseUrl = await startTestServer(t);

  // Public PG fetch
  const pgRes = await fetch(`${baseUrl}/api/applications/public/sunrise-pg-a8f21`);
  const pgBody = await pgRes.json();
  assert.equal(pgRes.status, 200);
  assert.equal(pgBody.data.pg.name, 'Sunrise PG');
  assert.equal(pgBody.data.pg.adminId, undefined);

  // Invalid slug returns 404
  const missingRes = await fetch(`${baseUrl}/api/applications/public/non-existent`);
  assert.equal(missingRes.status, 404);

  // Public submit without Aadhaar (optional)
  const form = new FormData();
  form.append('name', 'Aarav Verma');
  form.append('email', 'aarav@example.com');
  form.append('mobileNumber', '9876543211');
  form.append('fatherName', 'Rajesh Verma');

  const submitRes = await fetch(`${baseUrl}/api/applications/public/sunrise-pg-a8f21`, {
    method: 'POST',
    body: form,
  });
  const submitBody = await submitRes.json();
  assert.equal(submitRes.status, 201);
  assert.equal(submitBody.data.application.name, 'Aarav Verma');
  assert.equal(submitBody.data.application.aadhaarFront, undefined);
  assert.equal(submitBody.data.application.aadhaarBack, undefined);
});
