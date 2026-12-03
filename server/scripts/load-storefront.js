const { performance } = require('node:perf_hooks');

const [origin = 'http://127.0.0.1:5000', workersArg = '5', iterationsArg = '20'] = process.argv.slice(2);
const base = new URL(origin);
const workers = Number(workersArg);
const iterations = Number(iterationsArg);
if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) || !['http:', 'https:'].includes(base.protocol) ||
    base.pathname !== '/' || base.username || base.password || base.search || base.hash) {
  throw new Error('Use a localhost app origin or a loopback port forwarded to your staging app.');
}
if (!Number.isInteger(workers) || workers < 1 || workers > 25 || !Number.isInteger(iterations) || iterations < 1 || iterations > 250) {
  throw new Error('Use 1–25 workers and 1–250 requests per scenario.');
}

async function request(path) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(4000), redirect: 'error' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function runScenario(name, paths) {
  const samples = [];
  let next = 0;
  let errors = 0;
  await Promise.all(Array.from({ length: Math.min(workers, iterations) }, async () => {
    while (next < iterations) {
      const [path, accepts] = paths[next++ % paths.length];
      const started = performance.now();
      try {
        const result = await request(path);
        if (!accepts(result)) throw new Error('Response shape changed');
      } catch {
        errors += 1;
      } finally {
        samples.push(performance.now() - started);
      }
    }
  }));
  samples.sort((a, b) => a - b);
  const p95Ms = Math.round(samples[Math.ceil(samples.length * 0.95) - 1]);
  const passed = errors / samples.length < 0.01 && p95Ms <= 500;
  console.log(JSON.stringify({ scenario: name, requests: samples.length, workers, errors, p95Ms, passed }));
  return passed;
}

async function main() {
  const health = await request('/api/health');
  if (health.status !== 'ok' || health.database !== 'connected') throw new Error('Shop API health check failed.');
  const isList = (result) => result.success && Array.isArray(result.products);
  const sample = await request('/api/products?limit=1');
  if (!isList(sample) || !sample.products[0]?.slug) throw new Error('Seed at least one product in staging first.');
  const productPath = `/api/products/${encodeURIComponent(sample.products[0].slug)}`;
  const browsing = await runScenario('browsing', [
    ['/api/products?sort=storefront&limit=9', isList],
    ['/api/categories', (result) => result.success && Array.isArray(result.categories)],
    [productPath, (result) => result.success && Boolean(result.product?.id)],
  ]);
  const checkoutSession = await runScenario('checkout session', [
    ['/api/auth/session', (result) => result.success && result.authenticated === false],
  ]);
  if (!browsing || !checkoutSession) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`Load test could not start: ${error.message}`);
  process.exitCode = 1;
});
