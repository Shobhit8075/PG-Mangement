const mongoose = require('mongoose');
const PG = require('../models/PG');
const Room = require('../models/Room');
const Bed = require('../models/Bed');

const buildPGStatsMap = async (adminId, pgIds) => {
  if (!pgIds.length) return {};

  const objectAdminId = new mongoose.Types.ObjectId(adminId);
  const objectPgIds = pgIds.map((id) => new mongoose.Types.ObjectId(id));

  const [roomStats, bedStats] = await Promise.all([
    Room.aggregate([
      { $match: { adminId: objectAdminId, pgId: { $in: objectPgIds } } },
      { $group: { _id: '$pgId', totalRooms: { $sum: 1 } } },
    ]),
    Bed.aggregate([
      { $match: { adminId: objectAdminId, pgId: { $in: objectPgIds } } },
      {
        $group: {
          _id: { pgId: '$pgId', roomId: '$roomId' },
          totalBeds: { $sum: 1 },
          availableBeds: { $sum: { $cond: [{ $eq: ['$status', 'available'] }, 1, 0] } },
          occupiedBeds: { $sum: { $cond: [{ $eq: ['$status', 'occupied'] }, 1, 0] } },
        },
      },
      {
        $group: {
          _id: '$_id.pgId',
          totalBeds: { $sum: '$totalBeds' },
          availableBeds: { $sum: '$availableBeds' },
          availableRooms: {
            $sum: {
              $cond: [
                { $and: [{ $gt: ['$totalBeds', 0] }, { $eq: ['$occupiedBeds', 0] }] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
  ]);

  const statsMap = {};
  for (const id of pgIds) {
    statsMap[String(id)] = {
      totalRooms: 0,
      availableRooms: 0,
      totalBeds: 0,
      availableBeds: 0,
    };
  }

  for (const row of roomStats) {
    const key = String(row._id);
    if (statsMap[key]) statsMap[key].totalRooms = row.totalRooms;
  }

  for (const row of bedStats) {
    const key = String(row._id);
    if (statsMap[key]) {
      statsMap[key].totalBeds = row.totalBeds;
      statsMap[key].availableBeds = row.availableBeds;
      statsMap[key].availableRooms = row.availableRooms;
    }
  }

  return statsMap;
};

const formatPG = (pg, stats, admin) => ({
  id: pg._id,
  name: pg.name,
  address: pg.address,
  slug: pg.slug,
  owner: {
    name: admin?.name || '',
    phone: admin?.phone || '',
  },
  stats: stats || {
    totalRooms: 0,
    availableRooms: 0,
    totalBeds: 0,
    availableBeds: 0,
  },
  createdAt: pg.createdAt,
});

const ensureMissingSlugs = async (pgs) => {
  for (const pg of pgs) {
    if (!pg.slug) {
      pg.slug = PG.generateSlug(pg.name);
      await pg.save();
    }
  }
};

const createPG = async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const address = String(req.body?.address || '').trim();

    if (name.length < 2) {
      return res.status(400).json({ success: false, message: 'PG name must be at least 2 characters.' });
    }
    if (address.length < 4) {
      return res.status(400).json({ success: false, message: 'PG address must be at least 4 characters.' });
    }

    let createdPG = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        createdPG = await PG.create({
          adminId: req.adminId,
          owner: req.adminId,
          createdBy: req.adminId,
          name,
          address,
          slug: PG.generateSlug(name),
        });
        break;
      } catch (err) {
        if (err.code === 11000 && err.keyPattern?.slug && attempt < 2) {
          continue;
        }
        if (err.code === 11000 && err.keyPattern?.name) {
          return res.status(409).json({ success: false, message: 'A PG with this name already exists.' });
        }
        throw err;
      }
    }

    return res.status(201).json({
      success: true,
      message: 'PG created successfully',
      data: {
        pg: formatPG(createdPG, null, req.admin),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const getAllPGs = async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const filter = { adminId: req.adminId };
    if (search) {
      filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }

    const pgs = await PG.find(filter).sort({ createdAt: -1 });
    await ensureMissingSlugs(pgs);

    const statsMap = await buildPGStatsMap(
      req.adminId,
      pgs.map((pg) => pg._id)
    );

    return res.status(200).json({
      success: true,
      message: 'PGs fetched successfully',
      data: {
        pgs: pgs.map((pg) => formatPG(pg, statsMap[String(pg._id)], req.admin)),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const getPGDetails = async (req, res, next) => {
  try {
    const idOrSlug = String(req.params.idOrSlug || '').trim();
    if (!idOrSlug) {
      return res.status(400).json({ success: false, message: 'PG identifier is required.' });
    }

    const query = mongoose.Types.ObjectId.isValid(idOrSlug)
      ? { _id: idOrSlug, adminId: req.adminId }
      : { slug: idOrSlug.toLowerCase(), adminId: req.adminId };

    const pg = await PG.findOne(query);
    if (!pg) {
      return res.status(404).json({ success: false, message: 'PG not found.' });
    }

    await ensureMissingSlugs([pg]);
    const statsMap = await buildPGStatsMap(req.adminId, [pg._id]);

    return res.status(200).json({
      success: true,
      message: 'PG details fetched successfully',
      data: {
        pg: formatPG(pg, statsMap[String(pg._id)], req.admin),
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  buildPGStatsMap,
  createPG,
  getAllPGs,
  getPGDetails,
};
