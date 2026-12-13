const Owner = require("../models/Owner");
const PgBuilding = require("../models/PgBuilding");
const Plan = require("../models/Plan");
const Subscription = require("../models/Subscription");
const SubscriptionTemplate = require("../models/SubscriptionTemplate");
const Payment = require("../models/Payment");
const Staff = require("../models/Staff");
const Notification = require("../models/Notification");
const PlatformSettings = require("../models/PlatformSettings");
const Room = require("../models/Room");
const Application = require("../models/Application");
const Tenant = require("../models/Tenant");
const RentLedger = require("../models/RentLedger");
const OwnerNotification = require("../models/OwnerNotification");
const { hashPassword } = require("../utils/authToken");
const normalizePhone = require("../utils/normalizePhone");

const SEED_OWNERS = [
  {
    code: "OWN-101",
    name: "Rahul Sharma",
    email: "rahul.sharma@greenvalleypg.in",
    phone: "+91 98765 43210",
    city: "Bengaluru",
    pgCount: 1,
    planId: "PLAN-PRO",
    planName: "Growth Pro",
    monthlySpend: 4999,
    kycStatus: "Verified",
    status: "Active",
    joinedAt: "2026-03-14",
    gstin: "29ABCDE1234F1Z5",
    notes: "Multi-property operator in Koramangala & HSR Layout.",
  },
  {
    code: "OWN-102",
    name: "Amit Verma",
    email: "amit@sunrisehostel.com",
    phone: "+91 98112 77890",
    city: "Pune",
    pgCount: 1,
    planId: "PLAN-PRO",
    planName: "Growth Pro",
    monthlySpend: 4999,
    kycStatus: "Verified",
    status: "Active",
    joinedAt: "2026-04-02",
    gstin: "27FGHIJ5678K1Z2",
    notes: "Operates student hostels near Hinjewadi IT Park.",
  },
  {
    code: "OWN-103",
    name: "Priya Singh",
    email: "priya.singh@royalresidency.in",
    phone: "+91 99001 55432",
    city: "Hyderabad",
    pgCount: 1,
    planId: "PLAN-STARTER",
    planName: "Starter",
    monthlySpend: 1999,
    kycStatus: "Pending",
    status: "Pending",
    joinedAt: "2026-12-04",
    gstin: "",
    notes: "Awaiting Aadhaar & property ownership verification.",
  },
  {
    code: "OWN-104",
    name: "Vikas Kumar",
    email: "vikas@citycomfortpg.in",
    phone: "+91 97400 22119",
    city: "Bengaluru",
    pgCount: 1,
    planId: "PLAN-ENT",
    planName: "Enterprise",
    monthlySpend: 11999,
    kycStatus: "Verified",
    status: "Active",
    joinedAt: "2026-01-20",
    gstin: "29KLMNO9012P1Z8",
    notes: "Key enterprise partner across Whitefield & Bellandur.",
  },
  {
    code: "OWN-105",
    name: "Neha Kulkarni",
    email: "neha@safenestliving.com",
    phone: "+91 98223 11408",
    city: "Pune",
    pgCount: 1,
    planId: "PLAN-PRO",
    planName: "Growth Pro",
    monthlySpend: 4999,
    kycStatus: "Verified",
    status: "Active",
    joinedAt: "2026-06-18",
    gstin: "27PQRST3456U1Z1",
    notes: "Women-only luxury PG chain in Viman Nagar.",
  },
  {
    code: "OWN-106",
    name: "Sandeep Yadav",
    email: "sandeep@urbanstays.co",
    phone: "+91 96543 88901",
    city: "Gurugram",
    pgCount: 1,
    planId: "PLAN-STARTER",
    planName: "Starter",
    monthlySpend: 1999,
    kycStatus: "Pending",
    status: "Pending",
    joinedAt: "2026-12-08",
    gstin: "",
    notes: "New signup from DLF Phase 3.",
  },
  {
    code: "OWN-107",
    name: "Karthik Nair",
    email: "karthik@metrohivepg.in",
    phone: "+91 94440 67123",
    city: "Chennai",
    pgCount: 1,
    planId: "PLAN-ENT",
    planName: "Enterprise",
    monthlySpend: 11999,
    kycStatus: "Verified",
    status: "Active",
    joinedAt: "2026-02-11",
    gstin: "33VWXYZ7890A1Z3",
    notes: "OMR & Velachery co-living buildings.",
  },
  {
    code: "OWN-108",
    name: "Rohan Malhotra",
    email: "rohan@bluelotuspg.in",
    phone: "+91 98991 33412",
    city: "Noida",
    pgCount: 1,
    planId: "PLAN-STARTER",
    planName: "Starter",
    monthlySpend: 0,
    kycStatus: "Rejected",
    status: "Suspended",
    joinedAt: "2026-08-27",
    gstin: "",
    notes: "Suspended due to repeated tenant complaints & overdue renewal.",
  },
];

const SEED_PGS = [
  {
    code: "PG-201",
    name: "Green Valley PG — Koramangala",
    ownerId: "OWN-101",
    ownerName: "Rahul Sharma",
    city: "Bengaluru",
    area: "Koramangala 4th Block",
    type: "Co-living",
    totalBeds: 96,
    occupiedBeds: 88,
    minRent: 9500,
    maxRent: 16500,
    amenities: ["Wi-Fi", "AC", "Meals", "Laundry", "CCTV", "Power Backup"],
    status: "Approved",
    rating: 4.7,
    createdAtDate: "2026-03-18",
  },
  {
    code: "PG-202",
    name: "Sunrise Hostel — Hinjewadi",
    ownerId: "OWN-102",
    ownerName: "Amit Verma",
    city: "Pune",
    area: "Hinjewadi Phase 2",
    type: "Boys",
    totalBeds: 120,
    occupiedBeds: 102,
    minRent: 7500,
    maxRent: 12000,
    amenities: ["Wi-Fi", "Meals", "Gym", "Parking", "CCTV"],
    status: "Approved",
    rating: 4.5,
    createdAtDate: "2026-04-06",
  },
  {
    code: "PG-203",
    name: "Royal Residency — Madhapur",
    ownerId: "OWN-103",
    ownerName: "Priya Singh",
    city: "Hyderabad",
    area: "Madhapur",
    type: "Girls",
    totalBeds: 64,
    occupiedBeds: 41,
    minRent: 8500,
    maxRent: 14000,
    amenities: ["Wi-Fi", "AC", "Meals", "Biometric", "CCTV"],
    status: "Pending Review",
    rating: 4.3,
    createdAtDate: "2026-12-05",
  },
  {
    code: "PG-204",
    name: "City Comfort Elite — Whitefield",
    ownerId: "OWN-104",
    ownerName: "Vikas Kumar",
    city: "Bengaluru",
    area: "Whitefield",
    type: "Co-living",
    totalBeds: 180,
    occupiedBeds: 164,
    minRent: 11000,
    maxRent: 19500,
    amenities: ["Wi-Fi", "AC", "Meals", "Gym", "Housekeeping", "Power Backup"],
    status: "Approved",
    rating: 4.8,
    createdAtDate: "2026-01-25",
  },
  {
    code: "PG-205",
    name: "SafeNest Living — Viman Nagar",
    ownerId: "OWN-105",
    ownerName: "Neha Kulkarni",
    city: "Pune",
    area: "Viman Nagar",
    type: "Girls",
    totalBeds: 80,
    occupiedBeds: 74,
    minRent: 9000,
    maxRent: 15500,
    amenities: ["Wi-Fi", "AC", "Meals", "Biometric", "Laundry", "CCTV"],
    status: "Approved",
    rating: 4.9,
    createdAtDate: "2026-06-21",
  },
  {
    code: "PG-206",
    name: "Urban Stays — Cyber Hub",
    ownerId: "OWN-106",
    ownerName: "Sandeep Yadav",
    city: "Gurugram",
    area: "DLF Phase 3",
    type: "Boys",
    totalBeds: 52,
    occupiedBeds: 28,
    minRent: 8000,
    maxRent: 13500,
    amenities: ["Wi-Fi", "AC", "CCTV", "Power Backup"],
    status: "Pending Review",
    rating: 4.1,
    createdAtDate: "2026-12-09",
  },
  {
    code: "PG-207",
    name: "MetroHive Residences — OMR",
    ownerId: "OWN-107",
    ownerName: "Karthik Nair",
    city: "Chennai",
    area: "Sholinganallur",
    type: "Co-living",
    totalBeds: 150,
    occupiedBeds: 132,
    minRent: 8500,
    maxRent: 15000,
    amenities: ["Wi-Fi", "AC", "Meals", "Gym", "Parking", "Housekeeping"],
    status: "Approved",
    rating: 4.6,
    createdAtDate: "2026-02-15",
  },
  {
    code: "PG-208",
    name: "Blue Lotus PG — Sector 62",
    ownerId: "OWN-108",
    ownerName: "Rohan Malhotra",
    city: "Noida",
    area: "Sector 62",
    type: "Boys",
    totalBeds: 45,
    occupiedBeds: 18,
    minRent: 6500,
    maxRent: 10500,
    amenities: ["Wi-Fi", "Meals", "CCTV"],
    status: "Suspended",
    rating: 3.2,
    createdAtDate: "2026-08-29",
  },
];

const SEED_PLANS = [
  {
    code: "PLAN-STARTER",
    name: "Starter",
    tagline: "For single-building PG owners starting digital operations",
    monthlyPrice: 1999,
    yearlyPrice: 19990,
    maxPgs: 1,
    maxBeds: 75,
    commissionPercent: 2.5,
    badgeColor: "slate",
    popular: false,
    active: true,
    features: [
      "Up to 1 PG property & 75 beds",
      "Automated rent & UPI reminders",
      "Tenant KYC & digital onboarding",
      "Basic occupancy & dues reports",
      "Email & chat support",
    ],
  },
  {
    code: "PLAN-PRO",
    name: "Growth Pro",
    tagline: "Built for multi-branch PG operators scaling fast",
    monthlyPrice: 4999,
    yearlyPrice: 49990,
    maxPgs: 5,
    maxBeds: 400,
    commissionPercent: 1.5,
    badgeColor: "indigo",
    popular: true,
    active: true,
    features: [
      "Up to 5 PG properties & 400 beds",
      "Multi-staff role permissions",
      "Complaint & maintenance ticketing",
      "GST invoices & expense ledger",
      "Priority WhatsApp & phone support",
    ],
  },
  {
    code: "PLAN-ENT",
    name: "Enterprise",
    tagline: "Custom scale, API access & dedicated success manager",
    monthlyPrice: 11999,
    yearlyPrice: 119990,
    maxPgs: 25,
    maxBeds: 2500,
    commissionPercent: 0.75,
    badgeColor: "purple",
    popular: false,
    active: true,
    features: [
      "Up to 25 PG properties & 2,500 beds",
      "Custom branded tenant portal",
      "Biometric & smart-lock integrations",
      "Automated bank payout reconciliation",
      "Dedicated account manager & SLA",
    ],
  },
];

const SEED_SUBSCRIPTIONS = [
  {
    code: "SUB-301",
    ownerId: "OWN-101",
    ownerName: "Rahul Sharma",
    ownerEmail: "rahul.sharma@greenvalleypg.in",
    planId: "PLAN-PRO",
    planName: "Growth Pro",
    cycle: "Monthly",
    amount: 4999,
    status: "Active",
    startDate: "2026-11-15",
    renewalDate: "2026-12-15",
    autoRenew: true,
  },
  {
    code: "SUB-302",
    ownerId: "OWN-102",
    ownerName: "Amit Verma",
    ownerEmail: "amit@sunrisehostel.com",
    planId: "PLAN-PRO",
    planName: "Growth Pro",
    cycle: "Yearly",
    amount: 49990,
    status: "Active",
    startDate: "2026-04-02",
    renewalDate: "2027-04-02",
    autoRenew: true,
  },
  {
    code: "SUB-303",
    ownerId: "OWN-103",
    ownerName: "Priya Singh",
    ownerEmail: "priya.singh@royalresidency.in",
    planId: "PLAN-STARTER",
    planName: "Starter",
    cycle: "Monthly",
    amount: 1999,
    status: "Pending",
    startDate: "2026-12-04",
    renewalDate: "2027-01-04",
    autoRenew: true,
  },
  {
    code: "SUB-304",
    ownerId: "OWN-104",
    ownerName: "Vikas Kumar",
    ownerEmail: "vikas@citycomfortpg.in",
    planId: "PLAN-ENT",
    planName: "Enterprise",
    cycle: "Monthly",
    amount: 11999,
    status: "Active",
    startDate: "2026-11-20",
    renewalDate: "2026-12-20",
    autoRenew: true,
  },
  {
    code: "SUB-305",
    ownerId: "OWN-105",
    ownerName: "Neha Kulkarni",
    ownerEmail: "neha@safenestliving.com",
    planId: "PLAN-PRO",
    planName: "Growth Pro",
    cycle: "Monthly",
    amount: 4999,
    status: "Active",
    startDate: "2026-11-18",
    renewalDate: "2026-12-18",
    autoRenew: true,
  },
  {
    code: "SUB-306",
    ownerId: "OWN-106",
    ownerName: "Sandeep Yadav",
    ownerEmail: "sandeep@urbanstays.co",
    planId: "PLAN-STARTER",
    planName: "Starter",
    cycle: "Monthly",
    amount: 1999,
    status: "Trial",
    startDate: "2026-12-08",
    renewalDate: "2026-12-22",
    autoRenew: false,
  },
  {
    code: "SUB-307",
    ownerId: "OWN-107",
    ownerName: "Karthik Nair",
    ownerEmail: "karthik@metrohivepg.in",
    planId: "PLAN-ENT",
    planName: "Enterprise",
    cycle: "Yearly",
    amount: 119990,
    status: "Active",
    startDate: "2026-02-11",
    renewalDate: "2027-02-11",
    autoRenew: true,
  },
  {
    code: "SUB-308",
    ownerId: "OWN-108",
    ownerName: "Rohan Malhotra",
    ownerEmail: "rohan@bluelotuspg.in",
    planId: "PLAN-STARTER",
    planName: "Starter",
    cycle: "Monthly",
    amount: 1999,
    status: "Expired",
    startDate: "2026-10-01",
    renewalDate: "2026-11-01",
    autoRenew: false,
  },
];

const SEED_PAYMENTS = [
  {
    code: "PAY-9081",
    invoiceNo: "INV-2026-081",
    ownerId: "OWN-104",
    ownerName: "Vikas Kumar",
    pgName: "City Comfort Elite — Whitefield",
    type: "Subscription",
    method: "Razorpay UPI",
    amount: 11999,
    gstAmount: 2160,
    status: "Paid",
    date: "2026-12-10",
  },
  {
    code: "PAY-9080",
    invoiceNo: "INV-2026-080",
    ownerId: "OWN-101",
    ownerName: "Rahul Sharma",
    pgName: "Green Valley PG — Koramangala",
    type: "Subscription",
    method: "Card",
    amount: 4999,
    gstAmount: 900,
    status: "Paid",
    date: "2026-12-09",
  },
  {
    code: "PAY-9079",
    invoiceNo: "INV-2026-079",
    ownerId: "OWN-105",
    ownerName: "Neha Kulkarni",
    pgName: "SafeNest Living — Viman Nagar",
    type: "Platform Commission",
    method: "Bank Transfer",
    amount: 18450,
    gstAmount: 3321,
    status: "Paid",
    date: "2026-12-07",
  },
  {
    code: "PAY-9078",
    invoiceNo: "INV-2026-078",
    ownerId: "OWN-103",
    ownerName: "Priya Singh",
    pgName: "Royal Residency — Madhapur",
    type: "Subscription",
    method: "Razorpay UPI",
    amount: 1999,
    gstAmount: 360,
    status: "Pending",
    date: "2026-12-05",
  },
  {
    code: "PAY-9077",
    invoiceNo: "INV-2026-077",
    ownerId: "OWN-107",
    ownerName: "Karthik Nair",
    pgName: "MetroHive Residences — OMR",
    type: "Platform Commission",
    method: "Bank Transfer",
    amount: 24200,
    gstAmount: 4356,
    status: "Paid",
    date: "2026-12-03",
  },
  {
    code: "PAY-9076",
    invoiceNo: "INV-2026-076",
    ownerId: "OWN-108",
    ownerName: "Rohan Malhotra",
    pgName: "Blue Lotus PG — Sector 62",
    type: "Subscription",
    method: "Card",
    amount: 1999,
    gstAmount: 360,
    status: "Failed",
    date: "2026-11-29",
  },
  {
    code: "PAY-9075",
    invoiceNo: "INV-2026-075",
    ownerId: "OWN-102",
    ownerName: "Amit Verma",
    pgName: "Sunrise Hostel — Hinjewadi",
    type: "Setup Fee",
    method: "Razorpay UPI",
    amount: 3500,
    gstAmount: 630,
    status: "Refunded",
    date: "2026-11-22",
  },
];

const SEED_NOTIFICATIONS = [
  {
    code: "NTF-2",
    title: "Payment failed for Blue Lotus PG",
    message: "Auto-renewal charge of ₹1,999 failed due to card expiry.",
    time: "1 hour ago",
    unread: true,
    route: "/payments",
  },
  {
    code: "NTF-3",
    title: "New Enterprise upgrade",
    message:
      "Karthik Nair renewed MetroHive Residences on Enterprise Yearly plan.",
    time: "4 hours ago",
    unread: false,
    route: "/subscriptions",
  },
  {
    code: "NTF-4",
    title: "Monthly GST summary ready",
    message: "November platform commission & GST ledger is ready for export.",
    time: "1 day ago",
    unread: false,
    route: "/reports",
  },
];

const getSeedStaff = () => {
  const defaultPassHash = hashPassword(
    process.env.SUPER_ADMIN_PASSWORD || "StayEase@2026"
  );
  return [
    {
      code: "STF-01",
      name: "Shobhit Chaurasia",
      email: process.env.SUPER_ADMIN_EMAIL || "superadmin@stayease.in",
      phone: "+91 98100 11223",
      role: "Super Admin",
      department: "Executive",
      status: "Active",
      lastActive: "Just now",
      passwordHash: defaultPassHash,
    },
  ];
};

const seedIfEmpty = async () => {
  const superAdmin = await Staff.findOne({ role: "Super Admin" }).sort({
    createdAt: 1,
    _id: 1,
  });
  if (superAdmin) {
    await Staff.deleteMany({ _id: { $ne: superAdmin._id } });
  } else {
    await Staff.deleteMany({});
    await Staff.insertMany(getSeedStaff());
  }

  const [ownerCount, planCount, settingsCount] = await Promise.all([
    Owner.countDocuments(),
    Plan.countDocuments(),
    PlatformSettings.countDocuments(),
  ]);

  if (planCount === 0) await Plan.insertMany(SEED_PLANS);
  if (ownerCount === 0) {
    await Owner.insertMany(
      SEED_OWNERS.map((owner) => ({
        ...owner,
        phoneNormalized: normalizePhone(owner.phone) || undefined,
        passwordHash: hashPassword(owner.phone),
      }))
    );
  } else {
    const ownersNeedingBackfill = await Owner.find({
      $or: [
        { passwordHash: { $exists: false } },
        { passwordHash: "" },
        { phoneNormalized: { $exists: false } },
      ],
    }).select("+passwordHash +phoneNormalized");
    for (const owner of ownersNeedingBackfill) {
      let dirty = false;
      if (!owner.phoneNormalized && owner.phone) {
        owner.phoneNormalized = normalizePhone(owner.phone) || undefined;
        dirty = true;
      }
      if (!owner.passwordHash) {
        owner.passwordHash = hashPassword(owner.phone || "StayEase@2026");
        dirty = true;
      }
      if (dirty) await owner.save();
    }
  }

  if ((await PgBuilding.countDocuments()) === 0) {
    await PgBuilding.insertMany(
      SEED_PGS.map((pg) => ({
        ...pg,
        slug: `${pg.code.toLowerCase()}-${pg.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 36)}`,
        address: [pg.area, pg.city].filter(Boolean).join(", "),
      }))
    );
  } else {
    const pgsMissingSlug = await PgBuilding.find({
      $or: [{ slug: { $exists: false } }, { slug: "" }, { address: "" }],
    });
    for (const pg of pgsMissingSlug) {
      if (!pg.slug) {
        const base = `${pg.code || pg._id}-${pg.name || "pg"}`
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 42);
        pg.slug = base || String(pg._id);
      }
      if (!pg.address) {
        pg.address = [pg.area, pg.city].filter(Boolean).join(", ");
      }
      await pg.save();
    }
  }

  if ((await Subscription.countDocuments()) === 0) {
    await Subscription.insertMany(SEED_SUBSCRIPTIONS);
  }
  if ((await Payment.countDocuments()) === 0) await Payment.insertMany(SEED_PAYMENTS);
  if ((await Notification.countDocuments()) === 0) {
    await Notification.insertMany(SEED_NOTIFICATIONS);
  }
  if (settingsCount === 0) {
    await PlatformSettings.create({ key: "default" });
  }
};

const resetSeedData = async () => {
  await Promise.all([
    Owner.deleteMany({}),
    PgBuilding.deleteMany({}),
    Plan.deleteMany({}),
    Subscription.deleteMany({}),
    SubscriptionTemplate.deleteMany({}),
    Payment.deleteMany({}),
    Staff.deleteMany({}),
    Notification.deleteMany({}),
    PlatformSettings.deleteMany({}),
    Room.deleteMany({}),
    Application.deleteMany({}),
    Tenant.deleteMany({}),
    RentLedger.deleteMany({}),
    OwnerNotification.deleteMany({}),
  ]);
  await seedIfEmpty();
};

module.exports = { seedIfEmpty, resetSeedData };
