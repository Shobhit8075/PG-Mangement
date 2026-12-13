const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const Bed = require('../models/Bed');
const Payment = require('../models/Payment');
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

test('Home dashboard returns 5 summary cards, unread count, and day/week/month chart', async (t) => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';
  const adminId = '507f1f77bcf86cd799439011';
  const token = jwt.sign({ id: adminId, role: 'admin' }, process.env.JWT_SECRET);

  const orig = {
    adminFindById: Admin.findById,
    bedFind: Bed.find,
    paymentFind: Payment.find,
    appCount: Application.countDocuments,
    notifCount: Notification.countDocuments,
  };

  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  Admin.findById = async () => ({ _id: adminId, isActive: true });
  Bed.find = () => ({
    select: () => ({
      lean: async () => [
        { roomId: 'r1' },
        { roomId: 'r1' },
        { roomId: 'r2' },
      ],
    }),
  });
  Payment.find = (filter) => ({
    select: () => ({
      lean: async () => {
        if (filter.status === 'paid') {
          return [
            { amount: 8500, paidAt: now },
            { amount: 7000, paidAt: yesterday },
          ];
        }
        return [{ amount: 9000 }, { amount: 7500 }];
      },
    }),
  });
  Application.countDocuments = async () => 3;
  Notification.countDocuments = async () => 2;

  t.after(() => {
    Admin.findById = orig.adminFindById;
    Bed.find = orig.bedFind;
    Payment.find = orig.paymentFind;
    Application.countDocuments = orig.appCount;
    Notification.countDocuments = orig.notifCount;
  });

  const baseUrl = await startTestServer(t);

  // Anonymous blocked
  const anonRes = await fetch(`${baseUrl}/api/dashboard/home`);
  assert.equal(anonRes.status, 401);

  // Authenticated success
  const res = await fetch(`${baseUrl}/api/dashboard/home`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.success, true);
  assert.deepEqual(body.data.summary, {
    availableRooms: 2,
    availableBeds: 3,
    todayCollected: 8500,
    todayToCollect: 16500,
    pendingRequests: 3,
  });
  assert.equal(body.data.unreadNotifications, 2);
  assert.equal(body.data.chart.day.length, 7);
  assert.equal(body.data.chart.week.length, 4);
  assert.equal(body.data.chart.month.length, 6);
  assert.equal(body.data.chart.day[6].amount, 8500);
  assert.equal(body.data.chart.day[5].amount, 7000);
});
