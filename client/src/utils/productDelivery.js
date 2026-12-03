const gpsCategories = new Set(['vehicle-gps', 'magnetic-trackers', 'personal-gps']);

export const fuelSensorSetupMessage = 'Our technician will visit your site to set up the fuel sensor and configure its settings.';
export const dashcamSetupMessage = 'Our technician will visit your site to set up the dashcam and configure its settings.';

export function getOnSiteSetupMessage(product) {
  if (product?.category === 'fuel-sensors') return fuelSensorSetupMessage;
  if (product?.category === 'dash-cameras') return dashcamSetupMessage;
  return null;
}

export function getProductDelivery(product) {
  if (product?.category === 'fuel-sensors') return 'on-site-setup';
  if (gpsCategories.has(product?.category)) return 'free-shipping';
  if (product?.category === 'dash-cameras' &&
      /\b(?:gps|gnss)\b/i.test(`${product.title || ''} ${product.slug || ''} ${product.specs?.gnss || ''}`)) {
    return 'free-shipping';
  }
  return 'confirm-shipping';
}
