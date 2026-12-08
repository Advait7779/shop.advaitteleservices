const test = require('node:test');
const assert = require('node:assert/strict');
const { readCatalog, invalidateCatalog } = require('../src/services/catalogCache');

test('catalog reads share in-flight queries and invalidation forces a fresh query', async () => {
  let queries = 0;
  const load = async () => ++queries;
  assert.deepEqual(await Promise.all([readCatalog('catalog', load), readCatalog('catalog', load)]), [1, 1]);
  assert.equal(await readCatalog('catalog', load), 1);
  invalidateCatalog();
  assert.equal(await readCatalog('catalog', load), 2);
});

test('catalog load errors and missing entries are retried', async () => {
  await assert.rejects(readCatalog('retry', async () => { throw new Error('database unavailable'); }));
  assert.equal(await readCatalog('retry', async () => null), null);
  assert.equal(await readCatalog('retry', async () => 'available'), 'available');
});

test('visit batches count distinct committed visits once and update the counter once per batch', async () => {
  const seen = new Set();
  let increments = 0;
  let recorded = 1491;
  const displayOffset = 101744 - recorded;
  const dbPath = require.resolve('../src/config/db');
  require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: {
    $transaction: (work) => work({
      storefrontVisit: { createMany: async ({ data }) => {
        const previousSize = seen.size;
        for (const { id } of data) seen.add(id);
        return { count: seen.size - previousSize };
      } },
      storefrontViewCounter: {
        update: async ({ data }) => { increments += 1; recorded += data.recorded.increment; return { recorded, displayOffset }; },
        findUniqueOrThrow: async () => ({ recorded, displayOffset }),
      },
    }),
  } };
  const { recordVisit } = require('../src/services/storefrontVisits');
  const replies = await Promise.all(['visit-1', 'visit-2', 'visit-1'].map(recordVisit));
  assert.deepEqual(replies, [{ total: 101746 }, { total: 101746 }, { total: 101746 }]);
  assert.equal((await recordVisit('visit-1')).total, 101746);
  assert.equal(recorded, 1493);
  assert.equal(increments, 1);
});
