import test from 'node:test';
import assert from 'node:assert/strict';

function storage() {
  const data = new Map();
  return { getItem: (key) => data.get(key) || null, setItem: (key, value) => data.set(key, value) };
}

test('only consented, confirmed checkouts in this browser generate a purchase event once', async () => {
  const scripts = [];
  globalThis.window = Object.assign(new EventTarget(), { localStorage: storage(), sessionStorage: storage() });
  globalThis.document = {
    createElement: () => ({}),
    head: { appendChild: (script) => { scripts.push(script.src); queueMicrotask(() => script.onload()); } },
  };
  const tracking = await import('../src/services/purchaseTracking.js');
  const order = { id: 'fixture-order', status: 'PAID', totalAmount: 100, currency: 'INR',
    razorpayPaymentId: 'fixture-payment', shippingAddress: { fullName: 'Test Customer' } };
  tracking.configurePurchaseTracking({ google: { id: 'AW-1000', purchaseLabel: 'example' }, meta: { id: '12345' } });
  tracking.measureConfirmedPurchase(order);
  assert.equal(scripts.length, 0);
  tracking.setMeasurementPreference(true);
  tracking.measureConfirmedPurchase(order);
  tracking.rememberCheckoutOrder(order.id);
  tracking.measureConfirmedPurchase({ ...order, status: 'PENDING' });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(window.dataLayer.some((call) => call[0] === 'event'), false);
  assert.equal(window.fbq.queue.some((call) => call[2] === 'Purchase'), false);

  tracking.measureConfirmedPurchase(order);
  tracking.measureConfirmedPurchase(order);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(window.dataLayer.filter((call) => call[0] === 'event').map((call) => call[2]), [
    { send_to: 'AW-1000/example', value: 100, currency: 'INR', transaction_id: 'fixture-order' },
  ]);
  assert.deepEqual(window.fbq.queue.filter((call) => call[2] === 'Purchase'), [
    ['trackSingle', '12345', 'Purchase', { value: 100, currency: 'INR', order_id: 'fixture-order' }, { eventID: 'fixture-order' }],
  ]);
});
