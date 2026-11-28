const trackingCategories = new Set(['vehicle-gps', 'magnetic-trackers', 'personal-gps', 'fuel-sensors']);

function storefrontPriority({ category, slug, title }) {
  const productLabel = `${slug} ${title}`;
  if (/cctv/i.test(`${category} ${productLabel}`)) return 3;
  if (category === 'dash-cameras' || /dash[-_ ]?cam/i.test(productLabel)) return 2;
  return trackingCategories.has(category) ? 0 : 1;
}

export function sortStorefrontProducts(products) {
  return [...products].sort((a, b) => storefrontPriority(a) - storefrontPriority(b));
}
