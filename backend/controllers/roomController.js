const mongoose = require('mongoose');
const PG = require('../models/PG');
const Room = require('../models/Room');
const Bed = require('../models/Bed');
const Facility = require('../models/Facility');

const resolveAuthorizedPG = async (adminId, idOrSlug) => {
  const key = String(idOrSlug || '').trim();
  if (!key) return null;

  const query = mongoose.Types.ObjectId.isValid(key)
    ? { _id: key, adminId }
    : { slug: key.toLowerCase(), adminId };

  return PG.findOne(query).select('_id name address slug').lean();
};

const formatRoom = (room) => {
  const facilities =
    Array.isArray(room.facilitySnapshots) && room.facilitySnapshots.length > 0
      ? room.facilitySnapshots.map((item) => ({
          id: item.facilityId ? String(item.facilityId) : undefined,
          name: item.name,
        }))
      : (room.facilities || []).map((f) =>
          typeof f === 'object' && f !== null && f.name
            ? { id: String(f._id), name: f.name }
            : { id: String(f), name: '' }
        );

  return {
    id: room._id,
    pgId: room.pgId,
    roomNumber: room.roomNumber,
    roomType: room.roomType || 'Single Sharing',
    bedCapacity: room.bedCapacity ?? room.totalBeds ?? 1,
    roomRentOnly: room.roomRentOnly ?? room.monthlyRent ?? 0,
    foodRent: room.foodRent ?? 0,
    facilities,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  };
};

const validateAndResolveRoomPayload = async (body, adminId) => {
  const roomType = String(body?.roomType || '').trim();
  if (!Room.ROOM_TYPES.includes(roomType)) {
    return { error: `Room type must be one of: ${Room.ROOM_TYPES.join(', ')}.` };
  }

  const bedCapacity = Number(body?.bedCapacity);
  if (!Number.isInteger(bedCapacity) || bedCapacity < 1 || bedCapacity > 50) {
    return { error: 'Bed capacity must be a whole number between 1 and 50.' };
  }

  const roomRentOnly = Number(body?.roomRentOnly);
  if (!Number.isFinite(roomRentOnly) || roomRentOnly < 0) {
    return { error: 'Room rent must be 0 or greater.' };
  }

  const foodRent = Number(body?.foodRent);
  if (!Number.isFinite(foodRent) || foodRent < 0) {
    return { error: 'Food rent must be 0 or greater.' };
  }

  const rawFacilityIds = Array.isArray(body?.facilities) ? body.facilities : [];
  const uniqueIds = [...new Set(rawFacilityIds.map((id) => String(id).trim()).filter(Boolean))];

  for (const id of uniqueIds) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return { error: 'Invalid facility selection.' };
    }
  }

  let facilities = [];
  let facilitySnapshots = [];

  if (uniqueIds.length > 0) {
    const matched = await Facility.find({
      _id: { $in: uniqueIds },
      adminId,
      isActive: { $ne: false },
    })
      .select('_id name')
      .lean();

    if (matched.length !== uniqueIds.length) {
      return { error: 'One or more selected facilities were not found.' };
    }

    facilities = matched.map((f) => f._id);
    facilitySnapshots = matched.map((f) => ({ facilityId: f._id, name: f.name }));
  }

  return {
    data: {
      roomType,
      bedCapacity,
      totalBeds: bedCapacity,
      roomRentOnly,
      foodRent,
      monthlyRent: roomRentOnly,
      facilities,
      facilitySnapshots,
    },
  };
};

const getRoomTypes = (_req, res) => {
  return res.status(200).json({
    success: true,
    data: { roomTypes: Room.ROOM_TYPES },
  });
};

const getPGRooms = async (req, res, next) => {
  try {
    const pg = await resolveAuthorizedPG(req.adminId, req.params.idOrSlug);
    if (!pg) {
      return res.status(404).json({ success: false, message: 'PG not found.' });
    }

    const rooms = await Room.find({ adminId: req.adminId, pgId: pg._id }).lean();
    rooms.sort((a, b) =>
      String(a.roomNumber).localeCompare(String(b.roomNumber), undefined, { numeric: true })
    );

    return res.status(200).json({
      success: true,
      message: 'Rooms fetched successfully',
      data: {
        pg: { id: pg._id, name: pg.name, address: pg.address, slug: pg.slug },
        rooms: rooms.map(formatRoom),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const getRoomDetails = async (req, res, next) => {
  try {
    const pg = await resolveAuthorizedPG(req.adminId, req.params.idOrSlug);
    if (!pg) {
      return res.status(404).json({ success: false, message: 'PG not found.' });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.roomId)) {
      return res.status(400).json({ success: false, message: 'Invalid room ID.' });
    }

    const room = await Room.findOne({
      _id: req.params.roomId,
      adminId: req.adminId,
      pgId: pg._id,
    }).lean();

    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    return res.status(200).json({
      success: true,
      data: { room: formatRoom(room) },
    });
  } catch (error) {
    return next(error);
  }
};

const createSingleRoom = async (req, res, next) => {
  try {
    const pg = await resolveAuthorizedPG(req.adminId, req.params.idOrSlug);
    if (!pg) {
      return res.status(404).json({ success: false, message: 'PG not found.' });
    }

    const roomNumber = String(req.body?.roomNumber || '').trim();
    if (!roomNumber || roomNumber.length > 30) {
      return res.status(400).json({ success: false, message: 'Please enter a valid room number.' });
    }

    const parsed = await validateAndResolveRoomPayload(req.body, req.adminId);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const existing = await Room.findOne({
      adminId: req.adminId,
      pgId: pg._id,
      roomNumber,
    })
      .select('_id')
      .lean();

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Room ${roomNumber} already exists in this PG.`,
      });
    }

    const room = await Room.create({
      adminId: req.adminId,
      pgId: pg._id,
      roomNumber,
      ...parsed.data,
    });

    return res.status(201).json({
      success: true,
      message: `Room ${room.roomNumber} created successfully.`,
      data: { room: formatRoom(room) },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Room number already exists in this PG.',
      });
    }
    return next(error);
  }
};

const createMultipleRooms = async (req, res, next) => {
  try {
    const pg = await resolveAuthorizedPG(req.adminId, req.params.idOrSlug);
    if (!pg) {
      return res.status(404).json({ success: false, message: 'PG not found.' });
    }

    const count = Number(req.body?.numberOfRooms);
    const startNumber = Number(req.body?.startNumber);

    if (!Number.isInteger(count) || count < 1 || count > 200) {
      return res.status(400).json({
        success: false,
        message: 'Number of rooms must be a whole number between 1 and 200.',
      });
    }
    if (!Number.isInteger(startNumber) || startNumber < 1) {
      return res.status(400).json({
        success: false,
        message: 'Room start number must be a positive whole number.',
      });
    }

    const parsed = await validateAndResolveRoomPayload(req.body, req.adminId);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const roomNumbers = Array.from({ length: count }, (_, idx) => String(startNumber + idx));

    const conflicts = await Room.find({
      adminId: req.adminId,
      pgId: pg._id,
      roomNumber: { $in: roomNumbers },
    })
      .select('roomNumber')
      .lean();

    if (conflicts.length > 0) {
      const taken = conflicts.map((c) => c.roomNumber).join(', ');
      return res.status(409).json({
        success: false,
        message: `Cannot create rooms. Room number(s) already exist in this PG: ${taken}.`,
      });
    }

    const docs = roomNumbers.map((roomNumber) => ({
      adminId: req.adminId,
      pgId: pg._id,
      roomNumber,
      ...parsed.data,
    }));

    let created = [];
    try {
      created = await Room.insertMany(docs, { ordered: true });
    } catch (insertError) {
      if (Array.isArray(insertError.insertedDocs) && insertError.insertedDocs.length > 0) {
        const ids = insertError.insertedDocs.map((d) => d._id);
        await Room.deleteMany({ _id: { $in: ids }, adminId: req.adminId, pgId: pg._id }).catch(() => {});
      }
      if (insertError.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'One or more room numbers in this range already exist in this PG.',
        });
      }
      throw insertError;
    }

    return res.status(201).json({
      success: true,
      message: `${created.length} rooms created successfully.`,
      data: {
        rooms: created.map(formatRoom),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const updateRoom = async (req, res, next) => {
  try {
    const pg = await resolveAuthorizedPG(req.adminId, req.params.idOrSlug);
    if (!pg) {
      return res.status(404).json({ success: false, message: 'PG not found.' });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.roomId)) {
      return res.status(400).json({ success: false, message: 'Invalid room ID.' });
    }

    const room = await Room.findOne({
      _id: req.params.roomId,
      adminId: req.adminId,
      pgId: pg._id,
    });

    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    const roomNumber = String(req.body?.roomNumber || '').trim();
    if (!roomNumber || roomNumber.length > 30) {
      return res.status(400).json({ success: false, message: 'Please enter a valid room number.' });
    }

    const parsed = await validateAndResolveRoomPayload(req.body, req.adminId);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const duplicate = await Room.findOne({
      adminId: req.adminId,
      pgId: pg._id,
      roomNumber,
      _id: { $ne: room._id },
    })
      .select('_id')
      .lean();

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `Room ${roomNumber} already exists in this PG.`,
      });
    }

    room.roomNumber = roomNumber;
    room.roomType = parsed.data.roomType;
    room.bedCapacity = parsed.data.bedCapacity;
    room.totalBeds = parsed.data.totalBeds;
    room.roomRentOnly = parsed.data.roomRentOnly;
    room.foodRent = parsed.data.foodRent;
    room.monthlyRent = parsed.data.monthlyRent;
    room.facilities = parsed.data.facilities;
    room.facilitySnapshots = parsed.data.facilitySnapshots;

    await room.save();

    return res.status(200).json({
      success: true,
      message: `Room ${room.roomNumber} updated successfully.`,
      data: { room: formatRoom(room) },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Room number already exists in this PG.',
      });
    }
    return next(error);
  }
};

const checkRoomOccupancy = async (adminId, pgId, roomId) => {
  const occupiedBeds = await Bed.countDocuments({
    adminId,
    pgId,
    roomId,
    status: 'occupied',
  });
  if (occupiedBeds > 0) {
    return `has ${occupiedBeds} occupied bed(s)`;
  }

  if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
    const activeAllocations = await mongoose.connection.db
      .collection('allocations')
      .countDocuments({
        adminId: new mongoose.Types.ObjectId(adminId),
        roomId: new mongoose.Types.ObjectId(roomId),
        status: { $in: ['Active', 'active'] },
      });

    if (activeAllocations > 0) {
      return `has ${activeAllocations} active resident allocation(s)`;
    }
  }

  return null;
};

const deleteRoom = async (req, res, next) => {
  try {
    const pg = await resolveAuthorizedPG(req.adminId, req.params.idOrSlug);
    if (!pg) {
      return res.status(404).json({ success: false, message: 'PG not found.' });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.roomId)) {
      return res.status(400).json({ success: false, message: 'Invalid room ID.' });
    }

    const room = await Room.findOne({
      _id: req.params.roomId,
      adminId: req.adminId,
      pgId: pg._id,
    });

    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    const blockReason = await checkRoomOccupancy(req.adminId, pg._id, room._id);
    if (blockReason) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete Room ${room.roomNumber} because it ${blockReason}.`,
      });
    }

    await Bed.deleteMany({
      adminId: req.adminId,
      pgId: pg._id,
      roomId: room._id,
      status: 'available',
    });
    await Room.deleteOne({ _id: room._id, adminId: req.adminId, pgId: pg._id });

    return res.status(200).json({
      success: true,
      message: `Room ${room.roomNumber} deleted successfully.`,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getRoomTypes,
  getPGRooms,
  getRoomDetails,
  createSingleRoom,
  createMultipleRooms,
  updateRoom,
  deleteRoom,
};
