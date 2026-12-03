const prisma = require('../config/db');

const startingCount = 100_000;
const counterKey = { id: 'storefront' };
const batchSize = 100;
const maxPending = 400;
let pending = [];
let timer;
let flushing = false;

async function flushVisits() {
  clearTimeout(timer);
  timer = undefined;
  if (flushing || pending.length === 0) return;
  flushing = true;
  const batch = pending.splice(0, batchSize);
  try {
    const { recorded } = await prisma.$transaction(async (tx) => {
      const { count } = await tx.storefrontVisit.createMany({
        data: [...new Set(batch.map(({ visitId }) => visitId))].map((id) => ({ id })),
        skipDuplicates: true,
      });
      return count > 0
        ? tx.storefrontViewCounter.update({ where: counterKey, data: { recorded: { increment: count } } })
        : tx.storefrontViewCounter.findUniqueOrThrow({ where: counterKey });
    });
    for (const { resolve } of batch) resolve({ total: startingCount + recorded, startingCount });
  } catch (error) {
    for (const { reject } of batch) reject(error);
  } finally {
    flushing = false;
    if (pending.length) scheduleFlush();
  }
}

function scheduleFlush() {
  if (flushing) return;
  if (pending.length >= batchSize) void flushVisits();
  else timer ??= setTimeout(flushVisits, 100);
}

function recordVisit(visitId) {
  if (pending.length >= maxPending) return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    pending.push({ visitId, resolve, reject });
    scheduleFlush();
  });
}

module.exports = { recordVisit };
