const mongoose = require("mongoose");
const Owner = require("../models/Owner");
const PgBuilding = require("../models/PgBuilding");
const Room = require("../models/Room");
const Application = require("../models/Application");
const Tenant = require("../models/Tenant");
const RentLedger = require("../models/RentLedger");
const Subscription = require("../models/Subscription");
const OwnerNotification = require("../models/OwnerNotification");
const { parseMultipartForm } = require("../utils/multipartUpload");
const { sendGuestApplicationNotification } = require("../services/guestApplicationNotification");

const ROOM_TYPES = [
  "Single Sharing",
  "Double Sharing",
  "Triple Sharing",
  "Four Sharing",
  "Dormitory",
];

const FACILITIES = [
  { id: "wifi", name: "Wi-Fi" },
  { id: "ac", name: "AC" },
  { id: "attached-bath", name: "Attached Bath" },
  { id: "wardrobe", name: "Wardrobe" },
  { id: "study-table", name: "Study Table" },
  { id: "laundry", name: "Laundry" },
  { id: "geyser", name: "Geyser" },
  { id: "power-backup", name: "Power Backup" },
  { id: "cctv", name: "CCTV" },
];


const asyncHandler = (fn) => (req, res) =>
  Promise.resolve(fn(req, res)).catch((err) => {
    console.error("[Owner Controller Error]", err);
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A duplicate record already exists.",
      });
    }
    return res.status(500).json({
      success: false,
      message: err.message || "Unexpected server error",
    });
  });

const makeCode = (prefix) =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

const slugify = (text) =>
  String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const generateUniquePgSlug = async (name) => {
  const base = slugify(name) || "pg";
  let candidate = base;
  let suffix = 1;
  while (await PgBuilding.exists({ slug: candidate })) {
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
  return candidate;
};

const normalizeFacilities = (ids, customFacilities = []) => {
  if (!Array.isArray(ids)) return [];
  const facilityMap = new Map([...FACILITIES, ...customFacilities].map((facility) => [facility.id, facility]));
  const seen = new Set();
  const normalized = [];
  for (const raw of ids) {
    const id = typeof raw === "string" ? raw : raw?.id;
    if (!id || seen.has(id)) continue;
    const found = facilityMap.get(id);
    if (found) {
      seen.add(id);
      normalized.push(found);
    }
  }
  return normalized;
};

const findOwnerPg = async (ownerId, idOrSlug) => {
  if (!idOrSlug) return null;
  const clean = String(idOrSlug).trim();
  const or = [{ slug: clean.toLowerCase() }, { code: clean }];
  if (mongoose.Types.ObjectId.isValid(clean)) {
    or.push({ _id: clean });
  }
  return PgBuilding.findOne({ ownerId, $or: or });
};

const findPublicPg = async (idOrSlug) => {
  if (!idOrSlug) return null;
  const clean = String(idOrSlug).trim();
  const or = [{ slug: clean.toLowerCase() }, { code: clean }];
  if (mongoose.Types.ObjectId.isValid(clean)) {
    or.push({ _id: clean });
  }
  return PgBuilding.findOne({ $or: or });
};

const findOwnerRoom = async (ownerId, pgId, roomId) => {
  const clean = String(roomId || "").trim();
  const or = [{ code: clean }];
  if (mongoose.Types.ObjectId.isValid(clean)) {
    or.push({ _id: clean });
  }
  return Room.findOne({ ownerId, pgId, $or: or });
};

const createOwnerNotif = async (ownerId, title, message, route = "/", eventKey = "") => {
  try {
    await OwnerNotification.create({
      code: makeCode("ONF"),
      ownerId,
      ...(eventKey ? { eventKey } : {}),
      title,
      message,
      route,
      unread: true,
    });
  } catch (err) {
    if (err.code === 11000 && eventKey) return;
    console.error("[Owner Notification Error]", err.message);
  }
};

const dayDifference = (date, today) => {
  if (!date) return null;
  const target = new Date(`${date}T00:00:00.000Z`).getTime();
  const current = new Date(`${today}T00:00:00.000Z`).getTime();
  if (!Number.isFinite(target) || !Number.isFinite(current)) return null;
  return Math.round((target - current) / 86400000);
};

const syncOwnerReminders = async (ownerId) => {
  const today = toIsoDate(new Date());
  const [pendingRent, subscriptions] = await Promise.all([
    RentLedger.find({ ownerId, status: "Pending" }).select("code tenantName amount dueDate"),
    Subscription.find({ ownerId, status: { $in: ["Active", "Trial"] } })
      .select("code planName renewalDate")
      .sort({ renewalDate: 1 }),
  ]);

  for (const entry of pendingRent) {
    const remaining = dayDifference(entry.dueDate, today);
    if (remaining === null) continue;
    if (remaining < 0) {
      await createOwnerNotif(
        ownerId,
        "Rent overdue",
        `${entry.tenantName} has an overdue rent payment of ₹${Number(entry.amount || 0).toLocaleString("en-IN")}.`,
        "/ledger",
        `rent:${entry.code || entry._id}:overdue:${entry.dueDate}`
      );
    } else if (remaining === 0 || remaining === 1) {
      const dueText = remaining === 0 ? "today" : "tomorrow";
      await createOwnerNotif(
        ownerId,
        "Rent due soon",
        `${entry.tenantName}'s rent payment of ₹${Number(entry.amount || 0).toLocaleString("en-IN")} is due ${dueText}.`,
        "/ledger",
        `rent:${entry.code || entry._id}:due:${entry.dueDate}`
      );
    }
  }

  const expiringSubscription = subscriptions.find((item) => {
    const remaining = dayDifference(item.renewalDate, today);
    return remaining !== null && remaining >= 0 && remaining <= 7;
  });
  if (expiringSubscription) {
    const remaining = dayDifference(expiringSubscription.renewalDate, today);
    await createOwnerNotif(
      ownerId,
      "Plan ending soon",
      remaining === 0
        ? `${expiringSubscription.planName} ends today. Review your subscription plan.`
        : `${expiringSubscription.planName} ends in ${remaining} day${remaining === 1 ? "" : "s"}. Review your subscription plan.`,
      "/subscription",
      `subscription:${expiringSubscription.code || expiringSubscription._id}:expiring:${expiringSubscription.renewalDate}`
    );
  }
};

const getRoomStatsByPgIds = async (pgIds) => {
  if (!pgIds.length) return new Map();
  const rows = await Room.aggregate([
    { $match: { pgId: { $in: pgIds } } },
    {
      $group: {
        _id: "$pgId",
        totalRooms: { $sum: 1 },
        availableRooms: {
          $sum: { $cond: [{ $lt: ["$occupiedBeds", "$bedCapacity"] }, 1, 0] },
        },
        totalBeds: { $sum: "$bedCapacity" },
        occupiedBeds: { $sum: "$occupiedBeds" },
      },
    },
  ]);

  const map = new Map();
  for (const row of rows) {
    const totalBeds = row.totalBeds || 0;
    const occupiedBeds = Math.min(row.occupiedBeds || 0, totalBeds);
    map.set(row._id, {
      totalRooms: row.totalRooms || 0,
      availableRooms: row.availableRooms || 0,
      totalBeds,
      occupiedBeds,
      availableBeds: Math.max(0, totalBeds - occupiedBeds),
    });
  }
  return map;
};

const syncPgStats = async (pgDoc) => {
  const pgId = pgDoc.code || String(pgDoc._id);
  const rooms = await Room.find({ pgId }).lean();
  let totalBeds = 0;
  let occupiedBeds = 0;
  let minRent = null;
  let maxRent = null;

  for (const room of rooms) {
    const cap = Number(room.bedCapacity) || 0;
    const occ = Math.min(Number(room.occupiedBeds) || 0, cap);
    totalBeds += cap;
    occupiedBeds += occ;
    const combinedRent = (Number(room.roomRentOnly) || 0) + (Number(room.foodRent) || 0);
    if (minRent === null || combinedRent < minRent) minRent = combinedRent;
    if (maxRent === null || combinedRent > maxRent) maxRent = combinedRent;
  }

  pgDoc.totalBeds = totalBeds;
  pgDoc.occupiedBeds = occupiedBeds;
  pgDoc.minRent = minRent ?? 0;
  pgDoc.maxRent = maxRent ?? 0;
  await pgDoc.save();
};

const formatPgResponse = (pgDoc, statsMap, ownerInfo) => {
  const json = pgDoc.toJSON();
  const stats = statsMap.get(json.id) || {
    totalRooms: 0,
    availableRooms: 0,
    totalBeds: json.totalBeds || 0,
    occupiedBeds: json.occupiedBeds || 0,
    availableBeds: Math.max(0, (json.totalBeds || 0) - (json.occupiedBeds || 0)),
  };
  return {
    ...json,
    stats,
    owner: ownerInfo,
  };
};

const toIsoDate = (date) => date.toISOString().slice(0, 10);

const normalizeDateKey = (value) => {
  if (!value) return "";
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : toIsoDate(value);
  }

  const raw = String(value).trim();
  const isoDate = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoDate) return isoDate[1];

  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? "" : toIsoDate(parsed);
};

const ledgerChargeKey = (entry) => [
  String(entry.tenantName || "").trim().toLowerCase(),
  String(entry.title || "").trim().toLowerCase(),
  Number(entry.amount) || 0,
  normalizeDateKey(entry.dueDate),
].join("|");

const getCollectedEntries = (entries) => {
  const pendingKeys = new Set(
    entries.filter((entry) => entry.status === "Pending").map(ledgerChargeKey)
  );
  const countedKeys = new Set();
  return entries.filter((entry) => {
    if (entry.status !== "Paid") return false;
    const key = ledgerChargeKey(entry);
    if (pendingKeys.has(key) || countedKeys.has(key)) return false;
    countedKeys.add(key);
    return true;
  });
};

const buildCollectionChart = (paidEntries) => {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  // Today tab: daily collected payments for the most recent 7 days.
  const dayBuckets = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date(today);
    date.setUTCDate(today.getUTCDate() - i);
    dayBuckets.push({
      iso: toIsoDate(date),
      label: date.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }),
      amount: 0,
    });
  }
  const dayMap = new Map(dayBuckets.map((b) => [b.iso, b]));

  // Week: last 4 rolling 7-day buckets
  const weekBuckets = [];
  for (let w = 3; w >= 0; w -= 1) {
    const end = new Date(today);
    end.setUTCDate(today.getUTCDate() - w * 7);
    const start = new Date(end);
    start.setUTCDate(end.getUTCDate() - 6);
    weekBuckets.push({
      startIso: toIsoDate(start),
      endIso: toIsoDate(end),
      label: w === 0 ? "This Wk" : `${w}w ago`,
      amount: 0,
    });
  }

  // Month: last 6 calendar months
  const monthBuckets = [];
  for (let m = 5; m >= 0; m -= 1) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - m, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });
    monthBuckets.push({ key, label, amount: 0 });
  }
  const monthMap = new Map(monthBuckets.map((b) => [b.key, b]));

  for (const entry of paidEntries) {
    const paidDate = normalizeDateKey(entry.paidDate);
    const amount = Number(entry.amount) || 0;
    if (!paidDate || amount <= 0) continue;

    if (dayMap.has(paidDate)) {
      dayMap.get(paidDate).amount += amount;
    }

    for (const wb of weekBuckets) {
      if (paidDate >= wb.startIso && paidDate <= wb.endIso) {
        wb.amount += amount;
        break;
      }
    }

    const monthKey = paidDate.slice(0, 7);
    if (monthMap.has(monthKey)) {
      monthMap.get(monthKey).amount += amount;
    }
  }

  return {
    day: dayBuckets.map(({ label, amount }) => ({ label, amount })),
    week: weekBuckets.map(({ label, amount }) => ({ label, amount })),
    month: monthBuckets.map(({ label, amount }) => ({ label, amount })),
  };
};

// --- DASHBOARD & NOTIFICATIONS ---
exports.getDashboardHome = asyncHandler(async (req, res) => {
  const ownerId = req.owner.id;
  const todayIso = toIsoDate(new Date());

  await syncOwnerReminders(ownerId);

  const [pgs, rooms, pendingRequests, unreadNotifications, ledgerEntries, activeTenants] =
    await Promise.all([
      PgBuilding.find({ ownerId }).lean(),
      Room.find({ ownerId }).lean(),
      Application.countDocuments({ ownerId, status: "Pending" }),
      OwnerNotification.countDocuments({ ownerId, unread: true }),
      RentLedger.find({ ownerId }).lean(),
      Tenant.countDocuments({ ownerId, status: "Active" }),
    ]);

  let totalBeds = 0;
  let occupiedBeds = 0;
  let availableRooms = 0;

  for (const room of rooms) {
    const cap = Number(room.bedCapacity) || 0;
    const occ = Math.min(Number(room.occupiedBeds) || 0, cap);
    totalBeds += cap;
    occupiedBeds += occ;
    if (occ < cap) availableRooms += 1;
  }

  const paidEntries = getCollectedEntries(ledgerEntries);
  let todayCollected = 0;
  let todayToCollect = 0;

  for (const entry of ledgerEntries) {
    const amount = Number(entry.amount) || 0;
    if (entry.status === "Pending") {
      if (!entry.dueDate || entry.dueDate <= todayIso) {
        todayToCollect += amount;
      }
    }
  }
  for (const entry of paidEntries) {
    if (normalizeDateKey(entry.paidDate) === todayIso) {
      todayCollected += Number(entry.amount) || 0;
    }
  }

  return res.status(200).json({
    success: true,
    data: {
      unreadNotifications,
      summary: {
        totalPgs: pgs.length,
        totalRooms: rooms.length,
        availableRooms,
        totalBeds,
        occupiedBeds,
        availableBeds: Math.max(0, totalBeds - occupiedBeds),
        todayCollected,
        todayToCollect,
        pendingRequests,
        activeTenants,
      },
      chart: buildCollectionChart(paidEntries),
    },
  });
});

exports.getNotifications = asyncHandler(async (req, res) => {
  await syncOwnerReminders(req.owner.id);
  const list = await OwnerNotification.find({ ownerId: req.owner.id })
    .sort({ createdAt: -1 })
    .limit(25);
  return res.status(200).json({
    success: true,
    data: {
      notifications: list.map((n) => n.toJSON()),
    },
  });
});

exports.markNotificationsRead = asyncHandler(async (req, res) => {
  await OwnerNotification.updateMany(
    { ownerId: req.owner.id, unread: true },
    { unread: false }
  );
  return res.status(200).json({
    success: true,
    message: "Notifications marked as read",
  });
});

// --- PG PROPERTIES ---
exports.getPGs = asyncHandler(async (req, res) => {
  const ownerId = req.owner.id;
  const [pgs, ownerDoc] = await Promise.all([
    PgBuilding.find({ ownerId }).sort({ createdAt: -1 }),
    Owner.findOne({ code: ownerId }),
  ]);

  const pgIds = pgs.map((pg) => pg.code || String(pg._id));
  const statsMap = await getRoomStatsByPgIds(pgIds);
  const ownerInfo = {
    name: ownerDoc?.name || req.owner.name,
    phone: ownerDoc?.phone || req.owner.phone || "",
  };

  return res.status(200).json({
    success: true,
    data: {
      pgs: pgs.map((pg) => formatPgResponse(pg, statsMap, ownerInfo)),
    },
  });
});

exports.createPG = asyncHandler(async (req, res) => {
  const ownerId = req.owner.id;
  const { name, address, type } = req.body || {};
  const cleanName = String(name || "").trim();
  const cleanAddress = String(address || "").trim();

  if (cleanName.length < 2) {
    return res.status(400).json({
      success: false,
      message: "PG name must be at least 2 characters",
    });
  }
  if (cleanAddress.length < 4) {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid PG address",
    });
  }

  const ownerDoc =
    (await Owner.findOne({ code: ownerId })) ||
    (mongoose.Types.ObjectId.isValid(ownerId)
      ? await Owner.findById(ownerId)
      : null);

  const parts = cleanAddress
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const area = parts[0] || cleanAddress;
  const city = parts[parts.length - 1] || ownerDoc?.city || "India";

  const code = makeCode("PG");
  const slug = await generateUniquePgSlug(cleanName);
  const allowedTypes = ["Boys", "Girls", "Co-living"];
  const pgType = allowedTypes.includes(type) ? type : "Co-living";

  const pg = await PgBuilding.create({
    code,
    slug,
    name: cleanName,
    ownerId,
    ownerName: ownerDoc?.name || req.owner.name,
    address: cleanAddress,
    city,
    area,
    type: pgType,
    totalBeds: 0,
    occupiedBeds: 0,
    minRent: 0,
    maxRent: 0,
    status: "Approved",
  });

  if (ownerDoc) {
    ownerDoc.pgCount = await PgBuilding.countDocuments({ ownerId });
    await ownerDoc.save();
  }

  await createOwnerNotif(
    ownerId,
    "New PG property added",
    `${cleanName} is ready. Add rooms and share its QR code.`,
    `/pgs/${pg.slug}`
  );

  return res.status(201).json({
    success: true,
    message: "PG created successfully",
    data: {
      pg: formatPgResponse(pg, new Map(), {
        name: ownerDoc?.name || req.owner.name,
        phone: ownerDoc?.phone || req.owner.phone || "",
      }),
    },
  });
});

exports.updatePG = asyncHandler(async (req, res) => {
  const pg = await findOwnerPg(req.owner.id, req.params.idOrSlug);
  if (!pg) {
    return res.status(404).json({ success: false, message: "PG not found" });
  }

  const { name, address, type } = req.body || {};
  if (name !== undefined) {
    const cleanName = String(name).trim();
    if (cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "PG name must be at least 2 characters",
      });
    }
    pg.name = cleanName;
  }
  if (address !== undefined) {
    const cleanAddress = String(address).trim();
    if (cleanAddress.length < 4) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid PG address",
      });
    }
    pg.address = cleanAddress;
    const parts = cleanAddress
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    pg.area = parts[0] || cleanAddress;
    if (parts.length > 1) pg.city = parts[parts.length - 1];
  }
  if (type !== undefined && ["Boys", "Girls", "Co-living"].includes(type)) {
    pg.type = type;
  }

  await pg.save();
  const statsMap = await getRoomStatsByPgIds([pg.code || String(pg._id)]);
  return res.status(200).json({
    success: true,
    data: {
      pg: formatPgResponse(pg, statsMap, {
        name: req.owner.name,
        phone: req.owner.phone || "",
      }),
    },
  });
});

// --- ROOMS & FACILITIES ---
const getOwnerForCatalog = async (ownerId) => {
  let owner = await Owner.findOne({ code: ownerId });
  if (!owner && mongoose.Types.ObjectId.isValid(ownerId)) owner = await Owner.findById(ownerId);
  return owner;
};

const getCombinedRoomTypes = (owner) => {
  const hidden = new Set(owner?.hiddenRoomTypes || []);
  return [...ROOM_TYPES.filter((type) => !hidden.has(type)), ...(owner?.customRoomTypes || [])];
};
const getCombinedFacilities = (owner) => {
  const hidden = new Set(owner?.hiddenFacilityIds || []);
  return [...FACILITIES.filter((facility) => !hidden.has(facility.id)), ...(owner?.customFacilities || [])];
};

exports.getRoomTypes = asyncHandler(async (req, res) => {
  const owner = await getOwnerForCatalog(req.owner.id);
  return res.status(200).json({ success: true, data: { roomTypes: getCombinedRoomTypes(owner), customRoomTypes: owner?.customRoomTypes || [] } });
});

exports.getFacilities = asyncHandler(async (req, res) => {
  const owner = await getOwnerForCatalog(req.owner.id);
  return res.status(200).json({ success: true, data: { facilities: getCombinedFacilities(owner), customFacilities: owner?.customFacilities || [] } });
});

exports.createRoomType = asyncHandler(async (req, res) => {
  const name = String(req.body?.name || "").trim();
  if (name.length < 2 || name.length > 40) {
    return res.status(400).json({ success: false, message: "Room type name must be between 2 and 40 characters" });
  }
  const owner = await getOwnerForCatalog(req.owner.id);
  if (!owner) return res.status(404).json({ success: false, message: "Owner account not found" });
  if (getCombinedRoomTypes(owner).some((type) => type.toLowerCase() === name.toLowerCase())) {
    return res.status(409).json({ success: false, message: "This room type already exists" });
  }
  owner.customRoomTypes.push(name);
  await owner.save();
  return res.status(201).json({ success: true, data: { roomTypes: getCombinedRoomTypes(owner), customRoomTypes: owner.customRoomTypes } });
});

exports.deleteRoomType = asyncHandler(async (req, res) => {
  const name = String(req.query?.name || "").trim();
  if (!name) return res.status(400).json({ success: false, message: "Room type name is required" });
  const owner = await getOwnerForCatalog(req.owner.id);
  if (!owner) return res.status(404).json({ success: false, message: "Owner account not found" });
  if ((owner.customRoomTypes || []).includes(name)) {
    owner.customRoomTypes = owner.customRoomTypes.filter((type) => type !== name);
  } else if (ROOM_TYPES.includes(name)) {
    owner.hiddenRoomTypes = [...new Set([...(owner.hiddenRoomTypes || []), name])];
  }
  await owner.save();
  return res.status(200).json({ success: true, data: { roomTypes: getCombinedRoomTypes(owner), customRoomTypes: owner.customRoomTypes } });
});

exports.createFacility = asyncHandler(async (req, res) => {
  const name = String(req.body?.name || "").trim();
  if (name.length < 2 || name.length > 40) {
    return res.status(400).json({ success: false, message: "Facility name must be between 2 and 40 characters" });
  }
  const owner = await getOwnerForCatalog(req.owner.id);
  if (!owner) return res.status(404).json({ success: false, message: "Owner account not found" });
  if (getCombinedFacilities(owner).some((facility) => facility.name.toLowerCase() === name.toLowerCase())) {
    return res.status(409).json({ success: false, message: "This facility already exists" });
  }
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) return res.status(400).json({ success: false, message: "Facility name must contain letters or numbers" });
  const id = `custom-${slug}`;
  owner.customFacilities.push({ id, name });
  await owner.save();
  return res.status(201).json({ success: true, data: { facilities: getCombinedFacilities(owner), customFacilities: owner.customFacilities } });
});

exports.deleteFacility = asyncHandler(async (req, res) => {
  const owner = await getOwnerForCatalog(req.owner.id);
  if (!owner) return res.status(404).json({ success: false, message: "Owner account not found" });
  const id = String(req.params.id || "");
  if ((owner.customFacilities || []).some((facility) => facility.id === id)) {
    owner.customFacilities = owner.customFacilities.filter((facility) => facility.id !== id);
  } else if (FACILITIES.some((facility) => facility.id === id)) {
    owner.hiddenFacilityIds = [...new Set([...(owner.hiddenFacilityIds || []), id])];
  }
  await owner.save();
  return res.status(200).json({ success: true, data: { facilities: getCombinedFacilities(owner), customFacilities: owner.customFacilities } });
});

exports.getAllRooms = asyncHandler(async (req, res) => {
  const ownerId = req.owner.id;
  const { pgId, availability, search } = req.query || {};

  const pgs = await PgBuilding.find({ ownerId }).sort({ createdAt: -1 });
  const pgMap = new Map(pgs.map((pg) => [pg.code || String(pg._id), pg.toJSON()]));

  const filter = { ownerId };
  if (pgId && pgId !== "All") {
    filter.pgId = pgId;
  }
  if (search) {
    filter.roomNumber = { $regex: String(search).trim(), $options: "i" };
  }

  let rooms = await Room.find(filter).sort({ createdAt: -1 });
  if (availability === "available") {
    rooms = rooms.filter((r) => r.occupiedBeds < r.bedCapacity);
  } else if (availability === "full") {
    rooms = rooms.filter((r) => r.occupiedBeds >= r.bedCapacity);
  }

  return res.status(200).json({
    success: true,
    data: {
      pgs: Array.from(pgMap.values()),
      rooms: rooms.map((r) => {
        const json = r.toJSON();
        const pgInfo = pgMap.get(json.pgId);
        return {
          ...json,
          pgName: pgInfo?.name || "PG",
          pgSlug: pgInfo?.slug || json.pgId,
        };
      }),
    },
  });
});

exports.getPGRooms = asyncHandler(async (req, res) => {
  const pg = await findOwnerPg(req.owner.id, req.params.idOrSlug);
  if (!pg) {
    return res.status(404).json({ success: false, message: "PG not found" });
  }
  const pgId = pg.code || String(pg._id);
  const rooms = await Room.find({ ownerId: req.owner.id, pgId }).sort({
    roomNumber: 1,
  });

  const statsMap = await getRoomStatsByPgIds([pgId]);
  return res.status(200).json({
    success: true,
    data: {
      pg: formatPgResponse(pg, statsMap, {
        name: req.owner.name,
        phone: req.owner.phone || "",
      }),
      rooms: rooms.map((r) => r.toJSON()),
    },
  });
});

exports.createRoom = asyncHandler(async (req, res) => {
  const pg = await findOwnerPg(req.owner.id, req.params.idOrSlug);
  if (!pg) {
    return res.status(404).json({ success: false, message: "PG not found" });
  }

  const {
    roomNumber,
    roomType,
    bedCapacity,
    roomRentOnly,
    foodRent,
    facilities,
  } = req.body || {};
  const cleanRoomNumber = String(roomNumber || "").trim();
  const cap = Number(bedCapacity);
  const rent = Number(roomRentOnly);
  const food = Number(foodRent);

  if (!cleanRoomNumber) {
    return res
      .status(400)
      .json({ success: false, message: "Room number is required" });
  }
  if (!Number.isInteger(cap) || cap < 1 || cap > 50) {
    return res.status(400).json({
      success: false,
      message: "Bed capacity must be a whole number between 1 and 50",
    });
  }
  if (!Number.isFinite(rent) || rent < 0 || !Number.isFinite(food) || food < 0) {
    return res.status(400).json({
      success: false,
      message: "Room rent and food rent must be non-negative numbers",
    });
  }

  const pgId = pg.code || String(pg._id);
  const existing = await Room.exists({ pgId, roomNumber: cleanRoomNumber });
  if (existing) {
    return res.status(409).json({
      success: false,
      message: `Room ${cleanRoomNumber} already exists in this PG`,
    });
  }

  const catalogOwner = await getOwnerForCatalog(req.owner.id);
  const room = await Room.create({
    code: makeCode("RM"),
    pgId,
    ownerId: req.owner.id,
    roomNumber: cleanRoomNumber,
    roomType: roomType || ROOM_TYPES[0],
    bedCapacity: cap,
    occupiedBeds: 0,
    roomRentOnly: rent,
    foodRent: food,
    facilities: normalizeFacilities(facilities, catalogOwner?.customFacilities),
  });

  await syncPgStats(pg);

  return res.status(201).json({
    success: true,
    message: `Room ${cleanRoomNumber} created successfully.`,
    data: { room: room.toJSON() },
  });
});

exports.createRoomsBulk = asyncHandler(async (req, res) => {
  const pg = await findOwnerPg(req.owner.id, req.params.idOrSlug);
  if (!pg) {
    return res.status(404).json({ success: false, message: "PG not found" });
  }

  const {
    numberOfRooms,
    startNumber,
    roomType,
    bedCapacity,
    roomRentOnly,
    foodRent,
    facilities,
  } = req.body || {};

  const count = Number(numberOfRooms);
  const start = Number(startNumber);
  const cap = Number(bedCapacity);
  const rent = Number(roomRentOnly);
  const food = Number(foodRent);

  if (!Number.isInteger(count) || count < 1 || count > 200) {
    return res.status(400).json({
      success: false,
      message: "Number of rooms must be between 1 and 200",
    });
  }
  if (!Number.isInteger(start) || start < 1) {
    return res.status(400).json({
      success: false,
      message: "Room start number must be a positive whole number",
    });
  }
  if (!Number.isInteger(cap) || cap < 1 || cap > 50) {
    return res.status(400).json({
      success: false,
      message: "Bed capacity must be a whole number between 1 and 50",
    });
  }
  if (!Number.isFinite(rent) || rent < 0 || !Number.isFinite(food) || food < 0) {
    return res.status(400).json({
      success: false,
      message: "Room rent and food rent must be non-negative numbers",
    });
  }

  const pgId = pg.code || String(pg._id);
  const numbersToCreate = Array.from({ length: count }, (_, i) =>
    String(start + i)
  );
  const existingRooms = await Room.find(
    { pgId, roomNumber: { $in: numbersToCreate } },
    { roomNumber: 1 }
  ).lean();

  if (existingRooms.length > 0) {
    return res.status(409).json({
      success: false,
      message: `Room number(s) already exist: ${existingRooms
        .map((r) => r.roomNumber)
        .join(", ")}`,
    });
  }

  const catalogOwner = await getOwnerForCatalog(req.owner.id);
  const normalizedFacilities = normalizeFacilities(facilities, catalogOwner?.customFacilities);
  const docs = numbersToCreate.map((num) => ({
    code: makeCode("RM"),
    pgId,
    ownerId: req.owner.id,
    roomNumber: num,
    roomType: roomType || ROOM_TYPES[0],
    bedCapacity: cap,
    occupiedBeds: 0,
    roomRentOnly: rent,
    foodRent: food,
    facilities: normalizedFacilities,
  }));

  const inserted = await Room.insertMany(docs);
  await syncPgStats(pg);

  return res.status(201).json({
    success: true,
    message: `${inserted.length} rooms created successfully.`,
    data: { rooms: inserted.map((r) => r.toJSON()) },
  });
});

exports.updateRoom = asyncHandler(async (req, res) => {
  const pg = await findOwnerPg(req.owner.id, req.params.idOrSlug);
  if (!pg) {
    return res.status(404).json({ success: false, message: "PG not found" });
  }
  const pgId = pg.code || String(pg._id);
  const room = await findOwnerRoom(req.owner.id, pgId, req.params.roomId);
  if (!room) {
    return res.status(404).json({ success: false, message: "Room not found" });
  }

  const {
    roomNumber,
    roomType,
    bedCapacity,
    roomRentOnly,
    foodRent,
    facilities,
  } = req.body || {};

  if (roomNumber !== undefined) {
    const cleanNum = String(roomNumber).trim();
    if (!cleanNum) {
      return res
        .status(400)
        .json({ success: false, message: "Room number is required" });
    }
    if (cleanNum !== room.roomNumber) {
      const conflict = await Room.exists({ pgId, roomNumber: cleanNum });
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: `Room ${cleanNum} already exists in this PG`,
        });
      }
      room.roomNumber = cleanNum;
    }
  }

  if (bedCapacity !== undefined) {
    const cap = Number(bedCapacity);
    if (!Number.isInteger(cap) || cap < 1 || cap > 50) {
      return res.status(400).json({
        success: false,
        message: "Bed capacity must be between 1 and 50",
      });
    }
    if (cap < room.occupiedBeds) {
      return res.status(409).json({
        success: false,
        message: `Cannot reduce capacity below ${room.occupiedBeds} occupied bed(s)`,
      });
    }
    room.bedCapacity = cap;
  }

  if (roomType !== undefined) room.roomType = roomType;
  if (roomRentOnly !== undefined) room.roomRentOnly = Math.max(0, Number(roomRentOnly) || 0);
  if (foodRent !== undefined) room.foodRent = Math.max(0, Number(foodRent) || 0);
  if (facilities !== undefined) {
    const catalogOwner = await getOwnerForCatalog(req.owner.id);
    room.facilities = normalizeFacilities(facilities, catalogOwner?.customFacilities);
  }

  await room.save();
  await syncPgStats(pg);

  return res.status(200).json({
    success: true,
    message: "Room updated successfully.",
    data: { room: room.toJSON() },
  });
});

exports.deleteRoom = asyncHandler(async (req, res) => {
  const pg = await findOwnerPg(req.owner.id, req.params.idOrSlug);
  if (!pg) {
    return res.status(404).json({ success: false, message: "PG not found" });
  }
  const pgId = pg.code || String(pg._id);
  const room = await findOwnerRoom(req.owner.id, pgId, req.params.roomId);
  if (!room) {
    return res.status(404).json({ success: false, message: "Room not found" });
  }
  if (room.occupiedBeds > 0) {
    return res.status(409).json({
      success: false,
      message: "Vacate active tenants before deleting this room.",
    });
  }

  await room.deleteOne();
  await syncPgStats(pg);

  return res.status(200).json({
    success: true,
    message: "Room deleted successfully.",
  });
});

// --- PUBLIC APPLICATIONS ---
exports.getPublicPG = asyncHandler(async (req, res) => {
  const pg = await findPublicPg(req.params.slug);
  if (!pg) {
    return res.status(404).json({
      success: false,
      message: "PG application form not found",
    });
  }
  const json = pg.toJSON();
  return res.status(200).json({
    success: true,
    data: {
      pg: {
        id: json.id,
        slug: json.slug,
        name: json.name,
        address: json.address,
        city: json.city,
        area: json.area,
        type: json.type,
      },
    },
  });
});

exports.submitPublicApplication = asyncHandler(async (req, res) => {
  const pg = await findPublicPg(req.params.slug);
  if (!pg) {
    return res.status(404).json({
      success: false,
      message: "PG application form not found",
    });
  }

  const { fields, files } = await parseMultipartForm(req);
  const name = String(fields.name || "").trim();
  const email = String(fields.email || "").trim().toLowerCase();
  const mobileNumber = String(fields.mobileNumber || "").trim();
  const fatherName = String(fields.fatherName || "").trim();

  const digits = mobileNumber.replace(/\D/g, "");
  const validMobile =
    digits.length === 10 || (digits.length === 12 && digits.startsWith("91"));

  if (name.length < 2) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid full name",
    });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid email address",
    });
  }
  if (!validMobile) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid 10-digit mobile number",
    });
  }
  if (fatherName.length < 2) {
    return res.status(400).json({
      success: false,
      message: "Please enter father's full name",
    });
  }

  const application = await Application.create({
    code: makeCode("APP"),
    pgId: pg.code || String(pg._id),
    pgName: pg.name,
    pgSlug: pg.slug || pg.code || String(pg._id),
    ownerId: pg.ownerId,
    name,
    email,
    mobileNumber,
    fatherName,
    aadhaarFrontUrl: files.aadhaarFront?.url || "",
    aadhaarBackUrl: files.aadhaarBack?.url || "",
    status: "Pending",
  });

  await createOwnerNotif(
    pg.ownerId,
    "New tenant application",
    `${name} applied for ${pg.name}.`,
    "/applications",
    `application:${application.code}:created`
  );

  return res.status(201).json({
    success: true,
    message: "Application submitted successfully",
    data: {
      application: application.toJSON(),
    },
  });
});

// --- OWNER APPLICATIONS & TENANTS ---
exports.getApplications = asyncHandler(async (req, res) => {
  const ownerId = req.owner.id;
  const { status, pgId, search } = req.query || {};

  const filter = { ownerId };
  if (status && status !== "All") filter.status = status;
  if (pgId && pgId !== "All") filter.pgId = pgId;
  if (search) {
    const q = String(search).trim();
    filter.$or = [
      { name: { $regex: q, $options: "i" } },
      { email: { $regex: q, $options: "i" } },
      { mobileNumber: { $regex: q, $options: "i" } },
    ];
  }

  const [applications, pgs, availableRooms] = await Promise.all([
    Application.find(filter).sort({ createdAt: -1 }),
    PgBuilding.find({ ownerId }).sort({ name: 1 }),
    Room.find({ ownerId, $expr: { $lt: ["$occupiedBeds", "$bedCapacity"] } }).sort({
      roomNumber: 1,
    }),
  ]);

  return res.status(200).json({
    success: true,
    data: {
      applications: applications.map((a) => a.toJSON()),
      pgs: pgs.map((p) => p.toJSON()),
      availableRooms: availableRooms.map((r) => r.toJSON()),
    },
  });
});

exports.createApplication = asyncHandler(async (req, res) => {
  const { pgId, name, email, mobileNumber, fatherName } = req.body || {};
  const pg = await findOwnerPg(req.owner.id, pgId);
  if (!pg) {
    return res
      .status(404)
      .json({ success: false, message: "Selected PG was not found" });
  }

  const cleanName = String(name || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanMobile = String(mobileNumber || "").trim();
  const cleanFather = String(fatherName || "").trim();

  if (cleanName.length < 2 || !cleanMobile || cleanFather.length < 2) {
    return res.status(400).json({
      success: false,
      message: "Applicant name, mobile number, and father name are required",
    });
  }

  const application = await Application.create({
    code: makeCode("APP"),
    pgId: pg.code || String(pg._id),
    pgName: pg.name,
    pgSlug: pg.slug || pg.code || String(pg._id),
    ownerId: req.owner.id,
    name: cleanName,
    email: cleanEmail || `${cleanMobile.replace(/\D/g, "")}@applicant.local`,
    mobileNumber: cleanMobile,
    fatherName: cleanFather,
    status: "Pending",
  });

  return res.status(201).json({
    success: true,
    message: "Application added",
    data: { application: application.toJSON() },
  });
});

exports.approveApplication = asyncHandler(async (req, res) => {
  const ownerId = req.owner.id;
  const cleanId = String(req.params.id || "").trim();
  const or = [{ code: cleanId }];
  if (mongoose.Types.ObjectId.isValid(cleanId)) or.push({ _id: cleanId });

  const application = await Application.findOne({ ownerId, $or: or });
  if (!application) {
    return res
      .status(404)
      .json({ success: false, message: "Application not found" });
  }
  if (application.status !== "Pending") {
    return res.status(409).json({
      success: false,
      message: `Application is already ${application.status.toLowerCase()}`,
    });
  }

  const { roomId, includeFood = true, monthlyRent } = req.body || {};
  if (!roomId) {
    return res.status(400).json({
      success: false,
      message: "Please select a room to assign this tenant",
    });
  }

  const pg = await findOwnerPg(ownerId, application.pgId);
  if (!pg) {
    return res.status(404).json({ success: false, message: "PG not found" });
  }
  const pgId = pg.code || String(pg._id);
  const room = await findOwnerRoom(ownerId, pgId, roomId);
  if (!room) {
    return res.status(404).json({
      success: false,
      message: "Selected room not found in this PG",
    });
  }
  if (room.occupiedBeds >= room.bedCapacity) {
    return res.status(409).json({
      success: false,
      message: `Room ${room.roomNumber} has no available beds`,
    });
  }

  const defaultRent =
    (Number(room.roomRentOnly) || 0) +
    (includeFood ? Number(room.foodRent) || 0 : 0);
  const resolvedRent =
    monthlyRent !== undefined && Number.isFinite(Number(monthlyRent))
      ? Math.max(0, Number(monthlyRent))
      : defaultRent;

  const todayIso = toIsoDate(new Date());
  const tenant = await Tenant.create({
    code: makeCode("TEN"),
    ownerId,
    pgId,
    pgName: pg.name,
    roomId: room.code || String(room._id),
    roomNumber: room.roomNumber,
    applicationId: application.code || String(application._id),
    name: application.name,
    email: application.email,
    phone: application.mobileNumber,
    fatherName: application.fatherName,
    monthlyRent: resolvedRent,
    includeFood: Boolean(includeFood),
    joinDate: todayIso,
    status: "Active",
  });

  room.occupiedBeds += 1;
  await room.save();

  application.status = "Approved";
  application.assignedRoomId = room.code || String(room._id);
  application.assignedRoomNumber = room.roomNumber;
  application.reviewedAt = new Date();
  await application.save();

  // Create initial pending rent entry in Ledger if rent > 0
  let ledgerEntry = null;
  if (resolvedRent > 0) {
    ledgerEntry = await RentLedger.create({
      code: makeCode("LED"),
      ownerId,
      pgId,
      pgName: pg.name,
      roomId: room.code || String(room._id),
      roomNumber: room.roomNumber,
      tenantId: tenant.code || String(tenant._id),
      tenantName: tenant.name,
      tenantPhone: tenant.phone,
      title: "First Month Rent",
      billingMonth: todayIso.slice(0, 7),
      amount: resolvedRent,
      dueDate: todayIso,
      status: "Pending",
    });
  }

  await syncPgStats(pg);
  await createOwnerNotif(
    ownerId,
    "Tenant assigned",
    `${application.name} approved and assigned to Room ${room.roomNumber} (${pg.name}).`,
    "/ledger"
  );
  const guestNotification = await sendGuestApplicationNotification(application, "Approved", {
    roomNumber: room.roomNumber,
  });

  return res.status(200).json({
    success: true,
    message: `Approved and assigned to Room ${room.roomNumber}`,
    ...(guestNotification.warning ? { warning: guestNotification.warning } : {}),
    data: {
      application: application.toJSON(),
      tenant: tenant.toJSON(),
      ...(ledgerEntry ? { ledger: ledgerEntry.toJSON() } : {}),
    },
  });
});

exports.rejectApplication = asyncHandler(async (req, res) => {
  const ownerId = req.owner.id;
  const cleanId = String(req.params.id || "").trim();
  const or = [{ code: cleanId }];
  if (mongoose.Types.ObjectId.isValid(cleanId)) or.push({ _id: cleanId });

  const application = await Application.findOne({ ownerId, $or: or });
  if (!application) {
    return res
      .status(404)
      .json({ success: false, message: "Application not found" });
  }
  if (application.status !== "Pending") {
    return res.status(409).json({
      success: false,
      message: `Application is already ${application.status.toLowerCase()}`,
    });
  }

  application.status = "Rejected";
  application.rejectionReason = String(req.body?.reason || "").trim();
  application.reviewedAt = new Date();
  await application.save();
  const guestNotification = await sendGuestApplicationNotification(application, "Rejected", {
    reason: application.rejectionReason,
  });

  return res.status(200).json({
    success: true,
    message: "Application rejected",
    ...(guestNotification.warning ? { warning: guestNotification.warning } : {}),
    data: { application: application.toJSON() },
  });
});

exports.getTenants = asyncHandler(async (req, res) => {
  const { pgId, roomId, status = "Active" } = req.query || {};
  const filter = { ownerId: req.owner.id };
  if (pgId && pgId !== "All") filter.pgId = pgId;
  if (roomId) filter.roomId = String(roomId).trim();
  if (status && status !== "All") filter.status = status;

  const list = await Tenant.find(filter).sort({ createdAt: -1 });
  return res.status(200).json({
    success: true,
    data: { tenants: list.map((t) => t.toJSON()) },
  });
});

exports.vacateTenant = asyncHandler(async (req, res) => {
  const ownerId = req.owner.id;
  const cleanId = String(req.params.id || "").trim();
  const or = [{ code: cleanId }];
  if (mongoose.Types.ObjectId.isValid(cleanId)) or.push({ _id: cleanId });

  const tenant = await Tenant.findOne({ ownerId, $or: or });
  if (!tenant) {
    return res.status(404).json({ success: false, message: "Tenant not found" });
  }
  if (tenant.status === "Vacated") {
    return res
      .status(409)
      .json({ success: false, message: "Tenant already vacated" });
  }

  tenant.status = "Vacated";
  await tenant.save();

  const pg = await findOwnerPg(ownerId, tenant.pgId);
  const room = await findOwnerRoom(ownerId, tenant.pgId, tenant.roomId);
  if (room && room.occupiedBeds > 0) {
    room.occupiedBeds -= 1;
    await room.save();
  }
  if (pg) await syncPgStats(pg);

  return res.status(200).json({
    success: true,
    message: `${tenant.name} marked as vacated`,
    data: { tenant: tenant.toJSON() },
  });
});

// --- LEDGER & PAYMENTS ---
exports.getLedger = asyncHandler(async (req, res) => {
  const ownerId = req.owner.id;
  const { status, pgId, search } = req.query || {};

  const filter = { ownerId };
  if (status && status !== "All") filter.status = status;
  if (pgId && pgId !== "All") filter.pgId = pgId;
  if (search) {
    const q = String(search).trim();
    filter.$or = [
      { tenantName: { $regex: q, $options: "i" } },
      { roomNumber: { $regex: q, $options: "i" } },
      { title: { $regex: q, $options: "i" } },
    ];
  }

  const [entries, allOwnerEntries, pgs, activeTenants] = await Promise.all([
    RentLedger.find(filter).sort({ status: -1, dueDate: -1, createdAt: -1 }),
    RentLedger.find({ ownerId }).lean(),
    PgBuilding.find({ ownerId }).sort({ name: 1 }),
    Tenant.find({ ownerId, status: "Active" }).sort({ name: 1 }),
  ]);

  const todayIso = toIsoDate(new Date());
  let totalCollected = 0;
  let todayCollected = 0;
  let pendingTotal = 0;
  let pendingCount = 0;
  let paidCount = 0;

  for (const item of allOwnerEntries) {
    const amt = Number(item.amount) || 0;
    if (item.status === "Paid") {
      totalCollected += amt;
      paidCount += 1;
      if (normalizeDateKey(item.paidDate) === todayIso) todayCollected += amt;
    } else {
      pendingTotal += amt;
      pendingCount += 1;
    }
  }

  return res.status(200).json({
    success: true,
    data: {
      summary: {
        totalCollected,
        todayCollected,
        pendingTotal,
        pendingCount,
        paidCount,
      },
      entries: entries.map((e) => e.toJSON()),
      pgs: pgs.map((p) => p.toJSON()),
      tenants: activeTenants.map((t) => t.toJSON()),
    },
  });
});

exports.createLedgerEntry = asyncHandler(async (req, res) => {
  const ownerId = req.owner.id;
  const {
    pgId,
    tenantId,
    tenantName,
    tenantPhone,
    roomNumber,
    title,
    amount,
    dueDate,
    status,
    paymentMethod,
    notes,
  } = req.body || {};

  const pg = await findOwnerPg(ownerId, pgId);
  if (!pg) {
    return res
      .status(404)
      .json({ success: false, message: "Selected PG was not found" });
  }

  let linkedTenant = null;
  if (tenantId) {
    const or = [{ code: tenantId }];
    if (mongoose.Types.ObjectId.isValid(tenantId)) or.push({ _id: tenantId });
    linkedTenant = await Tenant.findOne({ ownerId, $or: or });
  }

  const resolvedName = String(linkedTenant?.name || tenantName || "").trim();
  const resolvedAmount = Number(amount);
  if (!resolvedName) {
    return res
      .status(400)
      .json({ success: false, message: "Tenant name is required" });
  }
  if (!Number.isFinite(resolvedAmount) || resolvedAmount <= 0) {
    return res
      .status(400)
      .json({ success: false, message: "Amount must be greater than zero" });
  }

  const todayIso = toIsoDate(new Date());
  const isPaid = status === "Paid";

  const entry = await RentLedger.create({
    code: makeCode("LED"),
    ownerId,
    pgId: pg.code || String(pg._id),
    pgName: pg.name,
    roomId: linkedTenant?.roomId || "",
    roomNumber: String(linkedTenant?.roomNumber || roomNumber || "").trim(),
    tenantId: linkedTenant ? linkedTenant.code || String(linkedTenant._id) : "",
    tenantName: resolvedName,
    tenantPhone: String(linkedTenant?.phone || tenantPhone || "").trim(),
    title: String(title || "Monthly Rent").trim(),
    billingMonth: (dueDate || todayIso).slice(0, 7),
    amount: resolvedAmount,
    dueDate: dueDate || todayIso,
    paidDate: isPaid ? todayIso : "",
    paymentMethod: isPaid ? paymentMethod || "UPI" : "",
    status: isPaid ? "Paid" : "Pending",
    notes: String(notes || "").trim(),
  });

  if (isPaid) {
    await createOwnerNotif(
      ownerId,
      "Rent received",
      `₹${resolvedAmount.toLocaleString("en-IN")} rent received from ${resolvedName}.`,
      "/ledger",
      `rent:${entry.code}:paid:${entry.paidDate}`
    );
  }

  return res.status(201).json({
    success: true,
    message: isPaid ? "Payment recorded" : "Rent due added to ledger",
    data: { entry: entry.toJSON() },
  });
});

exports.generateMonthlyLedger = asyncHandler(async (req, res) => {
  const ownerId = req.owner.id;
  const todayIso = toIsoDate(new Date());
  const billingMonth = String(req.body?.billingMonth || todayIso.slice(0, 7));

  const [tenants, existing] = await Promise.all([
    Tenant.find({ ownerId, status: "Active" }).lean(),
    RentLedger.find({ ownerId, billingMonth }).lean(),
  ]);

  const existingTenantIds = new Set(existing.map((e) => e.tenantId).filter(Boolean));
  const toCreate = [];

  for (const tenant of tenants) {
    const tid = tenant.code || String(tenant._id);
    if (existingTenantIds.has(tid) || !(Number(tenant.monthlyRent) > 0)) continue;
    toCreate.push({
      code: makeCode("LED"),
      ownerId,
      pgId: tenant.pgId,
      pgName: tenant.pgName,
      roomId: tenant.roomId,
      roomNumber: tenant.roomNumber,
      tenantId: tid,
      tenantName: tenant.name,
      tenantPhone: tenant.phone,
      title: `Monthly Rent (${billingMonth})`,
      billingMonth,
      amount: tenant.monthlyRent,
      dueDate: todayIso,
      status: "Pending",
    });
  }

  if (toCreate.length === 0) {
    return res.status(200).json({
      success: true,
      message: "All active tenants already have dues generated for this month.",
      data: { createdCount: 0 },
    });
  }

  await RentLedger.insertMany(toCreate);
  return res.status(201).json({
    success: true,
    message: `Generated ${toCreate.length} rent due(s) for ${billingMonth}.`,
    data: { createdCount: toCreate.length },
  });
});

exports.markLedgerPaid = asyncHandler(async (req, res) => {
  const ownerId = req.owner.id;
  const cleanId = String(req.params.id || "").trim();
  const or = [{ code: cleanId }];
  if (mongoose.Types.ObjectId.isValid(cleanId)) or.push({ _id: cleanId });

  const entry = await RentLedger.findOne({ ownerId, $or: or });
  if (!entry) {
    return res
      .status(404)
      .json({ success: false, message: "Ledger entry not found" });
  }
  if (entry.status === "Paid") {
    return res
      .status(409)
      .json({ success: false, message: "This entry is already paid" });
  }

  const allowedMethods = ["Cash", "UPI", "Bank Transfer", "Card", "Online"];
  const method = allowedMethods.includes(req.body?.paymentMethod)
    ? req.body.paymentMethod
    : "UPI";

  entry.status = "Paid";
  entry.paymentMethod = method;
  entry.paidDate = req.body?.paidDate || toIsoDate(new Date());
  if (req.body?.notes !== undefined) entry.notes = String(req.body.notes).trim();
  await entry.save();

  await createOwnerNotif(
    ownerId,
    "Rent received",
    `₹${Number(entry.amount || 0).toLocaleString("en-IN")} rent received from ${entry.tenantName}.`,
    "/ledger",
    `rent:${entry.code}:paid:${entry.paidDate}`
  );

  return res.status(200).json({
    success: true,
    message: `Payment collected from ${entry.tenantName}`,
    data: { entry: entry.toJSON() },
  });
});

exports.deleteLedgerEntry = asyncHandler(async (req, res) => {
  const ownerId = req.owner.id;
  const cleanId = String(req.params.id || "").trim();
  const or = [{ code: cleanId }];
  if (mongoose.Types.ObjectId.isValid(cleanId)) or.push({ _id: cleanId });

  const entry = await RentLedger.findOne({ ownerId, $or: or });
  if (!entry) {
    return res
      .status(404)
      .json({ success: false, message: "Ledger entry not found" });
  }
  if (entry.status === "Paid") {
    return res.status(409).json({
      success: false,
      message: "Paid entries cannot be deleted",
    });
  }

  await entry.deleteOne();
  return res.status(200).json({
    success: true,
    message: "Pending ledger entry deleted",
  });
});
