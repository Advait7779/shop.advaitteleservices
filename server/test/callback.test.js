const test = require('node:test');
const assert = require('node:assert/strict');

const dbPath = require.resolve('../src/config/db');
const insertedRows = [];
const selectedRows = [];
const savedCallback = {
  id: 'callback-1', phone: '9876543210', subject: 'Product Query: GPS tracker',
  createdAt: new Date('2026-11-28T10:00:00Z'),
};
const prisma = {
  $executeRaw: async (strings, ...values) => {
    insertedRows.push({ sql: strings.join('?'), values });
    return 1;
  },
  $queryRaw: async (strings, ...values) => {
    const sql = strings.join('?');
    selectedRows.push({ sql, values });
    return sql.includes('COUNT(*)') ? [{ totalCount: 26 }] : [savedCallback];
  },
};
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: prisma };

const controller = require('../src/controllers/storefrontController');
const { requirePermission } = require('../src/middleware/authMiddleware');

const response = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test('team callback rejects invalid mobile numbers', async () => {
  const res = response();
  await controller.requestTeamCallback({ body: { mobileNumber: '12345', source: 'home' } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(insertedRows.length, 0);
});

test('team callback records valid Indian mobile numbers with optional product context', async () => {
  const res = response();
  await controller.requestTeamCallback({
    body: {
      mobileNumber: '+91 98765 43210',
      productTitle: 'CP PLUS 4-CHANNEL FULL CCTV SETUP',
      productSlug: 'cp-plus-4ch-cctv-kit',
      source: 'product',
    },
  }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(res.body.success, true);
  assert.match(res.body.message, /9876543210/);
  assert.equal(insertedRows.length, 1);
  assert.equal(insertedRows[0].values[3], '9876543210');
});

test('admin callback list pages through callable requests and excludes historical enquiries', async () => {
  const res = response();
  await controller.getTeamCallbacksAdmin({ query: { page: '2' } }, res, assert.ifError);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { success: true, requests: [savedCallback], totalPages: 2 });
  assert.equal(selectedRows.length, 2);
  for (const { sql, values } of selectedRows) {
    assert.match(sql, /WHERE "name" = \? AND "phone" ~ \?/);
    assert.equal(values[0], 'Team Callback Request');
  }
  assert.match(selectedRows[0].sql, /ORDER BY "createdAt" DESC, "id" DESC/);
  assert.deepEqual(selectedRows[0].values.slice(2), [25, 25]);
});

test('full callback numbers require the owner permission', () => {
  const permission = requirePermission('callbacks');
  const staff = response();
  permission({ user: { adminAccess: 'SUPPORT' } }, staff, () => assert.fail('staff reached callback numbers'));
  assert.equal(staff.statusCode, 403);
  let ownerAllowed = false;
  permission({ user: { adminAccess: 'OWNER' } }, response(), () => { ownerAllowed = true; });
  assert.equal(ownerAllowed, true);
});
