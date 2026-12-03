const preferenceKey = 'advait_ad_measurement';
const preferenceEvent = 'advait-ad-measurement-updated';
const attemptedOrders = new Set();
const sentEvents = new Set();
let preference = read(preferenceKey);
let config = {};
let googleLoaded;
let metaLoaded;

function read(key, storage = 'localStorage') {
  try { return window[storage].getItem(key); } catch { return null; }
}

function write(key, value, storage = 'localStorage') {
  try { window[storage].setItem(key, value); } catch { /* Session can continue without browser storage. */ }
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.async = true;
    script.src = src;
    script.onload = resolve;
    script.onerror = () => { script.remove(); reject(new Error('Ad measurement script unavailable')); };
    document.head.appendChild(script);
  });
}

function startGoogle() {
  if (!googleLoaded) {
    window.dataLayer ||= [];
    window.gtag ||= function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { ad_storage: 'granted', ad_user_data: 'denied', ad_personalization: 'denied' });
    window.gtag('js', new Date());
    window.gtag('config', config.google.id, { send_page_view: false, allow_ad_personalization_signals: false, allow_enhanced_conversions: false });
    googleLoaded = loadScript(`https://www.googletagmanager.com/gtag/js?id=${config.google.id}`)
      .catch((error) => { googleLoaded = undefined; throw error; });
  }
  return googleLoaded;
}

function startMeta() {
  if (!metaLoaded) {
    if (!window.fbq) {
      const pixel = function (...args) {
        if (pixel.callMethod) pixel.callMethod(...args);
        else pixel.queue.push(args);
      };
      pixel.queue = [];
      pixel.push = pixel;
      pixel.loaded = true;
      pixel.version = '2.0';
      window.fbq = window._fbq = pixel;
      pixel('set', 'autoConfig', false, config.meta.id);
      pixel('init', config.meta.id);
      pixel('trackSingle', config.meta.id, 'PageView');
    }
    metaLoaded = loadScript('https://connect.facebook.net/en_US/fbevents.js')
      .catch((error) => { metaLoaded = undefined; throw error; });
  }
  return metaLoaded;
}

function startProviders() {
  if (preference !== 'allowed') return;
  if (config.google) void startGoogle().catch(() => {});
  if (config.meta) void startMeta().catch(() => {});
}

export function configurePurchaseTracking(settings) {
  config = settings;
  startProviders();
  window.dispatchEvent(new Event(preferenceEvent));
}

export function currentMeasurementPreference() { return preference; }

export function setMeasurementPreference(allowed) {
  preference = allowed ? 'allowed' : 'declined';
  write(preferenceKey, preference);
  window.gtag?.('consent', 'update', { ad_storage: allowed ? 'granted' : 'denied' });
  window.fbq?.('consent', allowed ? 'grant' : 'revoke');
  startProviders();
  window.dispatchEvent(new Event(preferenceEvent));
}

export function subscribeToMeasurement(listener) {
  window.addEventListener(preferenceEvent, listener);
  return () => window.removeEventListener(preferenceEvent, listener);
}

export function rememberCheckoutOrder(id) {
  if (!id) return;
  attemptedOrders.add(id);
  write(`advait_purchase_started:${id}`, 'yes', 'sessionStorage');
}

async function sendOnce(provider, id, ready, send) {
  await ready();
  const key = `advait_purchase:${provider}:${id}`;
  if (preference !== 'allowed' || sentEvents.has(key) || read(key)) return;
  send();
  sentEvents.add(key);
  write(key, 'sent');
}

export function measureConfirmedPurchase(order) {
  if (preference !== 'allowed' || !order?.razorpayPaymentId ||
      !['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(order.status) ||
      !(order.totalAmount > 0) || order.currency !== 'INR' ||
      !(attemptedOrders.has(order.id) || read(`advait_purchase_started:${order.id}`, 'sessionStorage'))) return;
  const { id, totalAmount: value, currency } = order;
  if (config.google) void sendOnce('google', id, startGoogle, () => window.gtag('event', 'conversion', {
    send_to: `${config.google.id}/${config.google.purchaseLabel}`, value, currency, transaction_id: id,
  })).catch(() => {});
  if (config.meta) void sendOnce('meta', id, startMeta, () => window.fbq(
    'trackSingle', config.meta.id, 'Purchase', { value, currency, order_id: id }, { eventID: id },
  )).catch(() => {});
}
