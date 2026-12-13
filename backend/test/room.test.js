const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const PG = require('../models/PG');
const Room = require('../models/Room');
const Bed = require('../models/Bed');
const Facility = require('../models/Facility');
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

test('PG Room creation, bulk numbering validation, edit, and occupied delete protection', async (t) => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';
  const adminId = new mongoose.Types.ObjectId().toString();
  const pgId = new mongoose.Types.ObjectId();
  const facWifiId = new mongoose.Types.ObjectId();
  const facAcId = new mongoose.Types.ObjectId();
  const token = jwt.sign({ id: adminId, role: 'admin' }, process.env.JWT_SECRET);

  const storedRooms = [];
  let occupiedBedCount = 0;

  const orig = {
    adminFindById: Admin.findById,
    pgFindOne: PG.findOne,
    facFind: Facility.find,
    roomFind: Room.find,
    roomFindOne: Room.findOne,
    roomCreate: Room.create,
    roomInsertMany: Room.insertMany,
    roomDeleteOne: Room.deleteOne,
    bedCount: Bed.countDocuments,
    bedDeleteMany: Bed.deleteMany,
  };

  Admin.findById = async () => ({ _id: adminId, isActive: true });
  PG.findOne = (q) => ({
    select: () => ({
      lean: async () =>
        String(q.adminId) === adminId && (q.slug === 'sunrise-pg' || String(q._id) === String(pgId))
          ? { _id: pgId, name: 'Sunrise PG', address: 'Indira Nagar', slug: 'sunrise-pg' }
          : null,
    }),
  });

  Facility.find = (q) => ({
    sort: () => ({
      select: () => ({
        lean: async () => [
          { _id: facWifiId, name: 'Wi-Fi' },
          { _id: facAcId, name: 'AC' },
        ],
      }),
    }),
    select: () => ({
      lean: async () =>
        [
          { _id: facWifiId, name: 'Wi-Fi' },
          { _id: facAcId, name: 'AC' },
        ].filter((f) => q._id.$in.includes(String(f._id))),
    }),
  });

  Room.find = (filter) => ({
    select: () => ({
      lean: async () => {
        const list = filter.roomNumber?.$in || [];
        return storedRooms.filter((r) => list.includes(r.roomNumber));
      },
    }),
    lean: async () => storedRooms,
  });

  Room.findOne = (filter) => {
    const match = () =>
      storedRooms.find((r) => {
        if (filter._id && String(r._id) !== String(filter._id)) return false;
        if (filter.roomNumber && r.roomNumber !== filter.roomNumber) return false;
        if (filter._id?.$ne && String(r._id) === String(filter._id.$ne)) return false;
        return true;
      }) || null;

    const result = match();
    const doc = result
      ? {
          ...result,
          async save() {
            const idx = storedRooms.findIndex((r) => String(r._id) === String(this._id));
            if (idx >= 0) storedRooms[idx] = { ...this };
            return this;
          },
        }
      : null;

    return {
      select: () => ({ lean: async () => result }),
      lean: async () => result,
      then: (resolve) => resolve(doc),
    };
  };

  Room.create = async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), ...data, createdAt: new Date(), updatedAt: new Date() };
    storedRooms.push(doc);
    return doc;
  };

  Room.insertMany = async (docs) => {
    const created = docs.map((d) => ({
      _id: new mongoose.Types.ObjectId(),
      ...d,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    storedRooms.push(...created);
    return created;
  };

  Room.deleteOne = async ({ _id }) => {
    const idx = storedRooms.findIndex((r) => String(r._id) === String(_id));
    if (idx >= 0) storedRooms.splice(idx, 1);
    return { deletedCount: 1 };
  };

  Bed.countDocuments = async () => occupiedBedCount;
  Bed.deleteMany = async () => ({ deletedCount: 0 });

  t.after(() => {
    Admin.findById = orig.adminFindById;
    PG.findOne = orig.pgFindOne;
    Facility.find = orig.facFind;
    Room.find = orig.roomFind;
    Room.findOne = orig.roomFindOne;
    Room.create = orig.roomCreate;
    Room.insertMany = orig.roomInsertMany;
    Room.deleteOne = orig.roomDeleteOne;
    Bed.countDocuments = orig.bedCount;
    Bed.deleteMany = orig.bedDeleteMany;
  });

  const baseUrl = await startTestServer(t);
  const authHeader = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  // 1. Fetch room types & facilities
  const typesRes = await fetch(`${baseUrl}/api/rooms/types`, { headers: authHeader });
  const typesBody = await typesRes.json();
  assert.equal(typesRes.status, 200);
  assert.deepEqual(typesBody.data.roomTypes, ['Single Sharing', 'Double Sharing', 'Triple Sharing']);

  const facRes = await fetch(`${baseUrl}/api/facilities`, { headers: authHeader });
  const facBody = await facRes.json();
  assert.equal(facRes.status, 200);
  assert.equal(facBody.data.facilities.length, 2);

  // 2. Single room creation
  const singleRes = await fetch(`${baseUrl}/api/pgs/sunrise-pg/rooms`, {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      roomNumber: '100',
      roomType: 'Double Sharing',
      bedCapacity: 2,
      roomRentOnly: 6500,
      foodRent: 2500,
      facilities: [String(facWifiId)],
    }),
  });
  const singleBody = await singleRes.json();
  assert.equal(singleRes.status, 201);
  assert.equal(singleBody.data.room.roomNumber, '100');
  assert.equal(singleBody.data.room.facilities[0].name, 'Wi-Fi');

  // 3. Reject duplicate room number
  const dupSingleRes = await fetch(`${baseUrl}/api/pgs/sunrise-pg/rooms`, {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      roomNumber: '100',
      roomType: 'Single Sharing',
      bedCapacity: 1,
      roomRentOnly: 8000,
      foodRent: 2000,
      facilities: [],
    }),
  });
  assert.equal(dupSingleRes.status, 409);

  // 4. Multiple rooms overlapping existing room 100 must fail completely (no partial creation)
  const overlapBulkRes = await fetch(`${baseUrl}/api/pgs/sunrise-pg/rooms/bulk`, {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      numberOfRooms: 7,
      startNumber: 95,
      roomType: 'Triple Sharing',
      bedCapacity: 3,
      roomRentOnly: 5500,
      foodRent: 2500,
      facilities: [],
    }),
  });
  assert.equal(overlapBulkRes.status, 409);
  assert.equal(storedRooms.length, 1);

  // 5. Multiple rooms starting at 101 creates 101..107
  const validBulkRes = await fetch(`${baseUrl}/api/pgs/sunrise-pg/rooms/bulk`, {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      numberOfRooms: 7,
      startNumber: 101,
      roomType: 'Triple Sharing',
      bedCapacity: 3,
      roomRentOnly: 5500,
      foodRent: 2500,
      facilities: [String(facWifiId), String(facAcId)],
    }),
  });
  const validBulkBody = await validBulkRes.json();
  assert.equal(validBulkRes.status, 201);
  assert.deepEqual(
    validBulkBody.data.rooms.map((r) => r.roomNumber),
    ['101', '102', '103', '104', '105', '106', '107']
  );

  // 6. Edit room 100 (retain own roomNumber and update rents)
  const room100Id = String(singleBody.data.room.id);
  const editRes = await fetch(`${baseUrl}/api/pgs/sunrise-pg/rooms/${room100Id}`, {
    method: 'PUT',
    headers: authHeader,
    body: JSON.stringify({
      roomNumber: '100',
      roomType: 'Double Sharing',
      bedCapacity: 2,
      roomRentOnly: 7000,
      foodRent: 3000,
      facilities: [String(facAcId)],
    }),
  });
  const editBody = await editRes.json();
  assert.equal(editRes.status, 200);
  assert.equal(editBody.data.room.roomRentOnly, 7000);
  assert.equal(editBody.data.room.foodRent, 3000);
  assert.equal(editBody.data.room.facilities[0].name, 'AC');

  // 7. Delete blocked when room has occupied beds
  occupiedBedCount = 1;
  const blockedDeleteRes = await fetch(`${baseUrl}/api/pgs/sunrise-pg/rooms/${room100Id}`, {
    method: 'DELETE',
    headers: authHeader,
  });
  assert.equal(blockedDeleteRes.status, 409);

  // 8. Delete succeeds when unoccupied
  occupiedBedCount = 0;
  const deleteRes = await fetch(`${baseUrl}/api/pgs/sunrise-pg/rooms/${room100Id}`, {
    method: 'DELETE',
    headers: authHeader,
  });
  assert.equal(deleteRes.status, 200);
  assert.equal(storedRooms.some((r) => r.roomNumber === '100'), false);
});
