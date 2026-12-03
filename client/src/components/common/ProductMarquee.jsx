import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Camera,
  Fuel,
  MapPin,
  Radio,
  ShieldCheck,
  Sun,
  Video,
} from 'lucide-react';

const CATEGORY_ICONS = {
  'vehicle-gps': MapPin,
  'magnetic-trackers': Radio,
  'fuel-sensors': Fuel,
  'personal-gps': ShieldCheck,
  'solar-cctv': Sun,
  'dash-cameras': Video,
  cctv: Camera,
};

const DEFAULT_MARQUEE_PRODUCTS = [
  { slug: 'a5-device', title: 'A5 DEVICE', category: 'vehicle-gps' },
  { slug: 'v5-device', title: 'V5 DEVICE', category: 'vehicle-gps' },
  { slug: 'obd-device', title: 'OBD DEVICE / OBD DEVICE WITH VOICE', category: 'vehicle-gps' },
  { slug: 'fuel-sensor-ble', title: 'FUEL SENSOR(BLE)', category: 'fuel-sensors' },
  { slug: 'magnetic-tracker', title: 'MAGNETIC TRACKER', category: 'magnetic-trackers' },
  { slug: 'magnetic-tracker-voice', title: 'MAGNETIC TRACKER WITH VOICE', category: 'magnetic-trackers' },
  { slug: 'simple-dashcam', title: 'SIMPLE DASHCAM (WITHOUT AI)', category: 'dash-cameras' },
  { slug: '4g-ai-gps-dashcam', title: '4G AI GPS DASHCAM', category: 'dash-cameras' },
  { slug: 'cctv-trueview-solar-4g', title: 'CCTV TRUEVIEW SOLAR 4G', category: 'solar-cctv' },
  { slug: 'cp-plus-4ch-cctv-kit', title: '4-CHANNEL FULL CCTV SETUP', category: 'cctv' },
  { slug: 'cp-plus-8ch-cctv-kit', title: '8-CHANNEL FULL CCTV SETUP', category: 'cctv' },
];

/**
 * Seamless horizontal marquee strip of direct storefront product links below the hero banner.
 */
const ProductMarquee = ({ products = [] }) => {
  const source = products.length > 0 ? products : DEFAULT_MARQUEE_PRODUCTS;
  const items = source
    .filter((product) => product?.slug && product?.title)
    .map((product) => ({
      slug: product.slug,
      title: product.title,
      Icon: CATEGORY_ICONS[product.category] || MapPin,
    }));

  if (items.length === 0) return null;

  return (
    <nav className="product-marquee border-b border-[#d4e0eb] bg-[#f5f8fb]" aria-label="Product quick links">
      <div className="product-marquee__track">
        {[false, true].map((isDuplicate) => (
          <div
            key={isDuplicate ? 'copy' : 'primary'}
            className="product-marquee__group"
            aria-hidden={isDuplicate || undefined}
          >
            {items.map(({ slug, title, Icon }) => (
              <Link
                key={`${isDuplicate ? 'dup-' : ''}${slug}`}
                to={`/product/${slug}`}
                tabIndex={isDuplicate ? -1 : undefined}
                className="group inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap border-r border-[#dce6ef] px-4 py-2.5 text-[12.5px] font-semibold tracking-tight text-[#172536] transition-colors hover:bg-white hover:text-[#0f1d2d] focus-visible:bg-white focus-visible:outline-none sm:min-h-[46px] sm:gap-2.5 sm:px-6 sm:py-3 sm:text-[13.5px]"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-[#385775] sm:h-4 sm:w-4" aria-hidden="true" />
                <span>{title}</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 shrink-0 text-[#5b7690] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        ))}
      </div>
    </nav>
  );
};

export default ProductMarquee;
