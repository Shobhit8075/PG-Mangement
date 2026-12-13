const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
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

test('Admin auth flow supports health, email/phone login, profile, and logout', async (t) => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';
  const passwordHash = await bcrypt.hash('Admin@123', 4);

  const fakeAdmin = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Demo PG Admin',
    email: 'admin@pgmanager.in',
    phone: '9876543210',
    publicCode: 'PG-123ABC',
    isActive: true,
    passwordHash,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  const originalFindOne = Admin.findOne;
  const originalFindById = Admin.findById;

  Admin.findOne = (query) => ({
    select: async () => {
      if (query.email === fakeAdmin.email) return fakeAdmin;
      if (query.phone?.$in?.includes(fakeAdmin.phone)) return fakeAdmin;
      return null;
    },
  });
  Admin.findById = async (id) => (id === fakeAdmin._id ? fakeAdmin : null);

  t.after(() => {
    Admin.findOne = originalFindOne;
    Admin.findById = originalFindById;
  });

  const baseUrl = await startTestServer(t);

  // Health check
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);

  // Anonymous profile blocked
  const anonRes = await fetch(`${baseUrl}/api/auth/profile`);
  assert.equal(anonRes.status, 401);

  // Login with email
  const emailRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'ADMIN@pgmanager.in', password: 'Admin@123' }),
  });
  const emailBody = await emailRes.json();
  assert.equal(emailRes.status, 200);
  assert.ok(emailBody.data.token);
  assert.equal(emailBody.data.admin.email, fakeAdmin.email);

  // Login with +91 phone
  const phoneRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: '+91 9876543210', password: 'Admin@123' }),
  });
  const phoneBody = await phoneRes.json();
  assert.equal(phoneRes.status, 200);
  assert.ok(phoneBody.data.token);

  // Authenticated profile + logout
  const profileRes = await fetch(`${baseUrl}/api/auth/profile`, {
    headers: { Authorization: `Bearer ${phoneBody.data.token}` },
  });
  const profileBody = await profileRes.json();
  assert.equal(profileRes.status, 200);
  assert.equal(profileBody.data.admin.phone, fakeAdmin.phone);

  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${phoneBody.data.token}` },
  });
  assert.equal(logoutRes.status, 200);

  // Validation & auth failures
  const badFormatRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'invalid', password: 'Admin@123' }),
  });
  assert.equal(badFormatRes.status, 400);

  const wrongPassRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: '9876543210', password: 'wrong' }),
  });
  assert.equal(wrongPassRes.status, 401);

  // Inactive admin check
  fakeAdmin.isActive = false;
  const inactiveRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: '9876543210', password: 'Admin@123' }),
  });
  assert.equal(inactiveRes.status, 403);
});
