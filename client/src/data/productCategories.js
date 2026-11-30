export const shopCategoryLink = (category, search, upcoming) => {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (search) params.set('search', search);
  if (upcoming) params.set('upcoming', upcoming);
  const query = params.toString();
  return query ? `/shop?${query}` : '/shop';
};

export const BUILT_IN_HEADER_CATEGORY_IDS = new Set([
  'vehicle-gps',
  'magnetic-trackers',
  'fuel-sensors',
  'personal-gps',
  'cctv',
  'solar-cctv',
  'dash-cameras',
  'security-doors',
]);

export const productCategories = [
  {
    id: 'vehicle-gps',
    label: 'Vehicle GPS',
    items: [
      { label: 'A5 GPS Tracker', search: 'A5 DEVICE' },
      { label: 'V5 GPS Tracker', search: 'V5 DEVICE' },
      { label: 'OBD GPS Tracker', search: 'OBD DEVICE' },
    ],
  },
  {
    id: 'magnetic-trackers',
    label: 'Magnetic Trackers',
    items: [
      { label: 'Magnetic Tracker', search: 'MAGNETIC TRACKER' },
      { label: 'Tracker with Voice', search: 'MAGNETIC TRACKER WITH VOICE' },
    ],
  },
  {
    id: 'fuel-sensors',
    label: 'Fuel Sensors',
    items: [
      { label: 'BLE Fuel Sensor', search: 'FUEL SENSOR(BLE)' },
    ],
  },
  {
    id: 'personal-gps',
    label: 'Personal GPS',
    items: [],
  },
  {
    id: 'cctv',
    label: 'CCTV',
    items: [
      { label: 'CP Plus 4CH CCTV Setup', search: 'CP PLUS 4-CHANNEL FULL CCTV SETUP' },
      { label: 'CP Plus 8CH CCTV Setup', search: 'CP PLUS 8-CHANNEL FULL CCTV SETUP' },
    ],
  },
  {
    id: 'solar-cctv',
    label: 'Solar CCTV',
    items: [
      { label: 'Solar 4G Camera', search: 'CCTV TRUEVIEW SOLAR 4G' },
    ],
  },
  {
    id: 'dash-cameras',
    label: 'Dashcam',
    items: [
      { label: 'AI Dashcam', search: '4G AI GPS DASHCAM' },
      { label: 'Simple Dashcam', upcoming: 'Simple Dashcam' },
    ],
  },
  {
    id: 'security-doors',
    label: 'Security Doors',
    items: [
      { label: 'Biometric', upcoming: 'Biometric Security Door' },
    ],
  },
];

export const headerNavMenus = [
  {
    id: 'gps',
    label: 'GPS',
    to: shopCategoryLink('gps'),
    items: [
      { label: 'A5 GPS Tracker', to: shopCategoryLink('vehicle-gps', 'A5 DEVICE') },
      { label: 'V5 GPS Tracker', to: shopCategoryLink('vehicle-gps', 'V5 DEVICE') },
      { label: 'OBD GPS Tracker', to: shopCategoryLink('vehicle-gps', 'OBD DEVICE') },
      { label: 'Magnetic Tracker', to: shopCategoryLink('magnetic-trackers', 'MAGNETIC TRACKER') },
      { label: 'Magnetic Tracker with Voice', to: shopCategoryLink('magnetic-trackers', 'MAGNETIC TRACKER WITH VOICE') },
      { label: 'BLE Fuel Sensor', to: shopCategoryLink('fuel-sensors', 'FUEL SENSOR(BLE)') },
    ],
  },
  {
    id: 'cctv',
    label: 'CCTV',
    to: shopCategoryLink('cctv'),
    items: [
      { label: 'CP Plus 4CH CCTV Setup', to: shopCategoryLink('cctv', 'CP PLUS 4-CHANNEL FULL CCTV SETUP') },
      { label: 'CP Plus 8CH CCTV Setup', to: shopCategoryLink('cctv', 'CP PLUS 8-CHANNEL FULL CCTV SETUP') },
    ],
  },
  {
    id: 'solar-cctv',
    label: 'Solar CCTV',
    to: shopCategoryLink('solar-cctv'),
    items: [
      { label: 'Solar 4G Camera', to: shopCategoryLink('solar-cctv', 'CCTV TRUEVIEW SOLAR 4G') },
    ],
  },
  {
    id: 'dash-cameras',
    label: 'Dashcam',
    to: shopCategoryLink('dash-cameras'),
    items: [
      { label: 'Simple Dashcam', to: shopCategoryLink('dash-cameras', '', 'Simple Dashcam') },
      { label: 'AI Dashcam', to: shopCategoryLink('dash-cameras', '4G AI GPS DASHCAM') },
    ],
  },
  {
    id: 'security-doors',
    label: 'Security Doors',
    to: shopCategoryLink('security-doors'),
    items: [
      { label: 'Biometric', to: shopCategoryLink('security-doors', '', 'Biometric Security Door') },
    ],
  },
];
