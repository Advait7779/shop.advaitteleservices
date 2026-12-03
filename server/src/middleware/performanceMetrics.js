const { performance } = require('node:perf_hooks');

const intervalMs = Number(process.env.PERFORMANCE_LOG_INTERVAL_MS ?? 60_000);
const boundaries = [50, 100, 250, 500, 1000, 2500, 5000, 10000];
const groups = new Map();
const routeNames = new Set(['auth/send-otp', 'auth/verify-otp', 'orders/create', 'orders/verify', 'orders/webhook', 'storefront/views']);
const sections = new Set(['health', 'products', 'categories', 'storefront', 'auth', 'cart', 'orders', 'admin']);
let timer;
let active = 0;

function logWindow() {
  if (groups.size === 0) return;
  const routes = Object.fromEntries([...groups].map(([name, data]) => {
    let cumulative = 0;
    const index = data.latency.findIndex((count) => (cumulative += count) >= Math.ceil(data.requests * 0.95));
    return [name, { requests: data.requests, clientErrors: data.clientErrors, serverErrors: data.serverErrors,
      aborted: data.aborted, p95UpperMs: boundaries[index] ?? null, maxMs: data.maxMs }];
  }));
  groups.clear();
  console.info(JSON.stringify({ event: 'performance.api', windowMs: intervalMs, active,
    rssMb: Math.round(process.memoryUsage.rss() / (1024 * 1024)), routes }));
}

function observeApi(req, res, next) {
  if (!Number.isFinite(intervalMs) || intervalMs < 1000) return next();
  const [section, action] = req.path.split('/').slice(1, 3);
  const candidate = `${section}/${action}`;
  const name = routeNames.has(candidate) ? candidate : sections.has(section) ? section : 'other';
  const started = performance.now();
  active += 1;
  timer ??= setInterval(logWindow, intervalMs).unref();
  res.once('close', () => {
    active -= 1;
    const duration = Math.ceil(performance.now() - started);
    const bucket = boundaries.findIndex((limit) => duration <= limit);
    let data = groups.get(name);
    if (!data) {
      data = { requests: 0, clientErrors: 0, serverErrors: 0, aborted: 0, maxMs: 0, latency: Array(boundaries.length + 1).fill(0) };
      groups.set(name, data);
    }
    data.requests += 1;
    data.latency[bucket < 0 ? boundaries.length : bucket] += 1;
    data.maxMs = Math.max(data.maxMs, duration);
    if (!res.writableFinished) data.aborted += 1;
    else if (res.statusCode >= 500) data.serverErrors += 1;
    else if (res.statusCode >= 400) data.clientErrors += 1;
  });
  return next();
}

module.exports = { observeApi };
