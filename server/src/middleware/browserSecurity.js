const tracking = require('../config/purchaseTracking');
const googleScript = tracking.google ? ' https://www.googletagmanager.com https://www.googleadservices.com https://www.google.com' : '';
const googleEvent = tracking.google ? ' https://www.googletagmanager.com https://www.google.com https://www.google.co.in https://www.googleadservices.com https://*.doubleclick.net' : '';
const metaScript = tracking.meta ? ' https://connect.facebook.net' : '';
const metaEvent = tracking.meta ? ' https://www.facebook.com' : '';

const policy = [
  "default-src 'self'",
  `script-src 'self' https://checkout.razorpay.com${googleScript}${metaScript}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  `img-src 'self' data: blob: https://*.razorpay.com${googleEvent}${metaEvent}`,
  `connect-src 'self' https://*.razorpay.com${googleEvent}${metaEvent}`,
  `frame-src https://*.razorpay.com${googleEvent}`,
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join('; ');

function browserSecurity(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  });
  if (process.env.NODE_ENV === 'production') {
    if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000');
    res.set(process.env.CSP_ENFORCE === 'true' ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only', policy);
  }
  next();
}

function protectBrowserWrites(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.get('x-advait-request') === '1') return next();
  return res.status(403).json({ success: false, message: 'Request could not be verified.' });
}

module.exports = { browserSecurity, protectBrowserWrites };
