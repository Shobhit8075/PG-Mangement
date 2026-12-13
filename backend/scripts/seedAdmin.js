const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Admin = require('../models/Admin');
const PG = require('../models/PG');
const Room = require('../models/Room');
const Bed = require('../models/Bed');
const Payment = require('../models/Payment');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const Facility = require('../models/Facility');

dotenv.config();

const daysAgo = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
};

const monthsAgo = (months) => {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  d.setDate(10);
  return d;
};

const seedSampleDashboardData = async (adminId) => {
  let didSeed = false;
  let pgs = await PG.find({ adminId }).lean();

  if (pgs.length === 0) {
    pgs = await PG.create([
      { adminId, name: 'Green Valley PG', city: 'Bengaluru', address: 'HSR Layout Sector 2' },
      { adminId, name: 'Sunrise Residency', city: 'Bengaluru', address: 'BTM 2nd Stage' },
    ]);

    const rooms = await Room.create([
      { adminId, pgId: pgs[0]._id, roomNumber: '101', totalBeds: 2, monthlyRent: 8500 },
      { adminId, pgId: pgs[0]._id, roomNumber: '102', totalBeds: 3, monthlyRent: 7000 },
      { adminId, pgId: pgs[0]._id, roomNumber: '103', totalBeds: 2, monthlyRent: 8500 },
      { adminId, pgId: pgs[1]._id, roomNumber: '201', totalBeds: 2, monthlyRent: 9000 },
      { adminId, pgId: pgs[1]._id, roomNumber: '202', totalBeds: 3, monthlyRent: 7500 },
    ]);

    const bedConfigs = [
      { room: rooms[0], statuses: ['occupied', 'available'] },
      { room: rooms[1], statuses: ['occupied', 'occupied', 'available'] },
      { room: rooms[2], statuses: ['occupied', 'occupied'] },
      { room: rooms[3], statuses: ['available', 'available'] },
      { room: rooms[4], statuses: ['occupied', 'occupied', 'available'] },
    ];

    const bedDocs = bedConfigs.flatMap(({ room, statuses }) =>
      statuses.map((status, idx) => ({
        adminId,
        pgId: room.pgId,
        roomId: room._id,
        bedNumber: `${room.roomNumber}-${String.fromCharCode(65 + idx)}`,
        status,
        monthlyRent: room.monthlyRent,
      }))
    );
    await Bed.insertMany(bedDocs);
    didSeed = true;
  }

  const [pg1, pg2] = [pgs[0], pgs[1] || pgs[0]];
  const now = new Date();

  if ((await Payment.countDocuments({ adminId })) === 0) {
    await Payment.create([
      { adminId, pgId: pg1._id, studentName: 'Rohan Sharma', roomNumber: '101', amount: 8500, status: 'paid', paidAt: now, dueDate: now },
      { adminId, pgId: pg1._id, studentName: 'Aman Verma', roomNumber: '102', amount: 7000, status: 'paid', paidAt: now, dueDate: now },
      { adminId, pgId: pg2._id, studentName: 'Karan Mehta', roomNumber: '201', amount: 9000, status: 'pending', dueDate: now },
      { adminId, pgId: pg2._id, studentName: 'Nikhil Rao', roomNumber: '202', amount: 7500, status: 'pending', dueDate: now },
      { adminId, pgId: pg1._id, studentName: 'Vikram Nair', roomNumber: '103', amount: 8500, status: 'paid', paidAt: daysAgo(1), dueDate: daysAgo(1) },
      { adminId, pgId: pg1._id, studentName: 'Siddharth Roy', roomNumber: '102', amount: 7000, status: 'paid', paidAt: daysAgo(2), dueDate: daysAgo(2) },
      { adminId, pgId: pg2._id, studentName: 'Arjun Das', roomNumber: '202', amount: 15000, status: 'paid', paidAt: daysAgo(4), dueDate: daysAgo(4) },
      { adminId, pgId: pg1._id, studentName: 'Rahul Singh', roomNumber: '101', amount: 8500, status: 'paid', paidAt: daysAgo(5), dueDate: daysAgo(5) },
      { adminId, pgId: pg1._id, studentName: 'Dev Patel', roomNumber: '103', amount: 17000, status: 'paid', paidAt: daysAgo(10), dueDate: daysAgo(10) },
      { adminId, pgId: pg2._id, studentName: 'Kabir Joshi', roomNumber: '201', amount: 24000, status: 'paid', paidAt: daysAgo(17), dueDate: daysAgo(17) },
      { adminId, pgId: pg1._id, studentName: 'Mohit Gupta', roomNumber: '102', amount: 21000, status: 'paid', paidAt: daysAgo(24), dueDate: daysAgo(24) },
      { adminId, pgId: pg1._id, studentName: 'Historical Batch', roomNumber: '101', amount: 42000, status: 'paid', paidAt: monthsAgo(1), dueDate: monthsAgo(1) },
      { adminId, pgId: pg2._id, studentName: 'Historical Batch', roomNumber: '201', amount: 38500, status: 'paid', paidAt: monthsAgo(2), dueDate: monthsAgo(2) },
      { adminId, pgId: pg1._id, studentName: 'Historical Batch', roomNumber: '102', amount: 46000, status: 'paid', paidAt: monthsAgo(3), dueDate: monthsAgo(3) },
      { adminId, pgId: pg2._id, studentName: 'Historical Batch', roomNumber: '202', amount: 34000, status: 'paid', paidAt: monthsAgo(4), dueDate: monthsAgo(4) },
      { adminId, pgId: pg1._id, studentName: 'Historical Batch', roomNumber: '103', amount: 29500, status: 'paid', paidAt: monthsAgo(5), dueDate: monthsAgo(5) },
    ]);
    didSeed = true;
  }

  if ((await Facility.countDocuments({ adminId })) === 0) {
    await Facility.insertMany(
      ['Wi-Fi', 'AC', 'Laundry', 'Power Backup', 'RO Water', 'CCTV', 'Parking', 'Geyser'].map(
        (name) => ({ adminId, name })
      )
    );
    didSeed = true;
  }

  if ((await Application.countDocuments({ adminId })) === 0) {
    await Application.insertMany([
      { adminId, pgId: pg1._id, name: 'Pranav Kulkarni', applicantName: 'Pranav Kulkarni', email: 'pranav@example.com', mobileNumber: '9820011223', phone: '9820011223', fatherName: 'Suresh Kulkarni', preferredSharing: '2 Sharing', status: 'pending' },
      { adminId, pgId: pg2._id, name: 'Ananya Iyer', applicantName: 'Ananya Iyer', email: 'ananya@example.com', mobileNumber: '9820044556', phone: '9820044556', fatherName: 'Ramesh Iyer', preferredSharing: 'Single', status: 'pending' },
      { adminId, pgId: pg1._id, name: 'Tarun Bansal', applicantName: 'Tarun Bansal', email: 'tarun@example.com', mobileNumber: '9820077889', phone: '9820077889', fatherName: 'Manoj Bansal', preferredSharing: '3 Sharing', status: 'pending' },
    ]);
    didSeed = true;
  }

  if ((await Notification.countDocuments({ adminId })) === 0) {
    await Notification.insertMany([
      { adminId, title: 'New Bed Request', message: 'Pranav Kulkarni applied for 2 Sharing in Green Valley PG.' },
      { adminId, title: 'Rent Due Today', message: '2 tenants have rent payments due today totaling ₹16,500.' },
    ]);
    didSeed = true;
  }

  return didSeed;
};

const seedAdmin = async () => {
  const name = process.env.SEED_ADMIN_NAME || 'Demo PG Admin';
  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@pgmanager.in').trim().toLowerCase();
  const phone = (process.env.SEED_ADMIN_PHONE || '9876543210').replace(/\D/g, '').slice(-10);
  const password = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';

  await connectDB();

  let admin = await Admin.findOne({ $or: [{ email }, { phone }] });
  if (!admin) {
    const passwordHash = await bcrypt.hash(password, 10);
    admin = await Admin.create({ name, email, phone, passwordHash });
    console.log(`Dev admin created -> Email: ${admin.email} | Phone: ${admin.phone} | Password: ${password}`);
  } else {
    console.log(`Dev admin ready -> Email: ${admin.email} | Phone: ${admin.phone} | Password: ${password}`);
  }

  const seededDashboard = await seedSampleDashboardData(admin._id);
  console.log(seededDashboard ? 'Sample PG/Rooms/Beds/Payments/Requests seeded.' : 'Sample data already exists.');

  await mongoose.disconnect();
};

seedAdmin().catch(async (error) => {
  console.error('Seed failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
