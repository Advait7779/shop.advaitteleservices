import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/common/ProductCard';
import TrackingMapHero from '../components/common/TrackingMapHero';
import ProductMarquee from '../components/common/ProductMarquee';
import TalkToTeamCard from '../components/common/TalkToTeamCard';
import { sortStorefrontProducts } from '../utils/productCatalogOrder';
import { ArrowRight } from 'lucide-react';
import {
  MapPinColorIcon,
  CameraColorIcon,
  CarColorIcon,
  BikeColorIcon,
  TruckColorIcon,
  BusColorIcon,
  FleetColorIcon,
  ShieldColorIcon,
  OfficeColorIcon,
  HomeColorIcon,
  WarehouseColorIcon,
  FarmColorIcon,
  PackageColorIcon,
  FuelColorIcon,
  SignalColorIcon,
  DashcamColorIcon,
  SunColorIcon,
  GridColorIcon,
} from '../components/common/ColorIcons';

const BOX_IMAGE_BY_SLUG = {
  'a5-device': '/products/a5-device-box.jpg',
  'v5-device': '/products/v5-device-box.jpg',
  'obd-device': '/products/obd-device-box.jpg',
  'fuel-sensor-ble': '/products/fuel-sensor-ble-box.jpg',
  'magnetic-tracker': '/products/magnetic-tracker-box.jpg',
  'magnetic-tracker-voice': '/products/magnetic-tracker-voice-box.jpg',
  '4g-ai-gps-dashcam': '/products/simple-dashcam-box.jpg',
  'simple-dashcam': '/products/simple-dashcam-box.jpg',
};

const QUICK_CATEGORY_TILES = [
  {
    id: 'vehicle-gps',
    label: 'GPS Trackers',
    to: '/shop?category=vehicle-gps',
    fallbackSlug: 'a5-device',
    tint: 'bg-[#eef4fa]',
    Icon: MapPinColorIcon,
  },
  {
    id: 'magnetic-trackers',
    label: 'Magnetic GPS',
    to: '/shop?category=magnetic-trackers',
    fallbackSlug: 'magnetic-tracker',
    tint: 'bg-[#eef4fa]',
    Icon: SignalColorIcon,
  },
  {
    id: 'fuel-sensors',
    label: 'Fuel Sensors',
    to: '/shop?category=fuel-sensors',
    fallbackSlug: 'fuel-sensor-ble',
    tint: 'bg-[#eef4fa]',
    Icon: FuelColorIcon,
  },
  {
    id: 'dash-cameras',
    label: 'Dashcams',
    to: '/shop?category=dash-cameras',
    fallbackSlug: '4g-ai-gps-dashcam',
    tint: 'bg-[#eef4fa]',
    Icon: DashcamColorIcon,
  },
  {
    id: 'solar-cctv',
    label: 'Solar CCTV',
    to: '/shop?category=solar-cctv',
    fallbackSlug: 'cctv-trueview-solar-4g',
    tint: 'bg-[#eef4fa]',
    Icon: SunColorIcon,
  },
  {
    id: 'cctv',
    label: 'CCTV Kits',
    to: '/shop?category=cctv',
    fallbackSlug: 'cp-plus-4ch-cctv-kit',
    tint: 'bg-[#eef4fa]',
    Icon: CameraColorIcon,
  },
];

const SHOWCASE_SECTIONS = [
  {
    id: 'wired-gps',
    eyebrow: 'WIRED & PLUG-PLAY',
    title: 'Vehicle GPS Trackers',
    description: 'Continuous-power tracking with ignition alerts, remote engine cut-off, and route history playback.',
    categories: ['vehicle-gps'],
    to: '/shop?category=vehicle-gps',
    ctaLabel: 'View Vehicle GPS',
    usableFor: [
      { label: 'Car', Icon: CarColorIcon },
      { label: 'Bike', Icon: BikeColorIcon },
      { label: 'Truck', Icon: TruckColorIcon },
      { label: 'Bus', Icon: BusColorIcon },
      { label: 'Fleet', Icon: FleetColorIcon },
    ],
  },
  {
    id: 'wireless-fuel',
    eyebrow: 'WIRELESS & FLEET',
    title: 'Magnetic & Fuel Sensors',
    description: 'Zero-wiring portable trackers with strong neodymium magnets plus wireless Bluetooth diesel monitoring.',
    categories: ['magnetic-trackers', 'fuel-sensors'],
    to: '/shop?category=magnetic-trackers',
    ctaLabel: 'Explore Trackers',
    usableFor: [
      { label: 'Car', Icon: CarColorIcon },
      { label: 'Truck', Icon: TruckColorIcon },
      { label: 'Tanker', Icon: FuelColorIcon },
      { label: 'Cargo', Icon: PackageColorIcon },
      { label: 'Assets', Icon: ShieldColorIcon },
    ],
  },
  {
    id: 'dashcams',
    eyebrow: '4G CLOUD & LOCAL WI-FI',
    title: 'AI & Simple Dashcams',
    description: 'Full HD road & cabin recording — choose live 4G AI cloud streaming or zero-subscription local Wi-Fi playback.',
    categories: ['dash-cameras'],
    to: '/shop?category=dash-cameras',
    ctaLabel: 'View Dashcams',
    usableFor: [
      { label: 'Car', Icon: CarColorIcon },
      { label: 'Cab / Taxi', Icon: FleetColorIcon },
      { label: 'Truck', Icon: TruckColorIcon },
      { label: 'Bus', Icon: BusColorIcon },
    ],
  },
  {
    id: 'cctv-solar',
    eyebrow: 'PROPERTY SECURITY',
    title: 'CCTV & Solar Cameras',
    description: 'Solar-powered 4G outdoor surveillance and complete 4/8-channel wired kits built for 24×7 protection.',
    categories: ['solar-cctv', 'cctv'],
    to: '/shop?category=cctv',
    ctaLabel: 'View CCTV & Solar',
    usableFor: [
      { label: 'Home', Icon: HomeColorIcon },
      { label: 'Office', Icon: OfficeColorIcon },
      { label: 'Warehouse', Icon: WarehouseColorIcon },
      { label: 'Farm', Icon: FarmColorIcon },
    ],
  },
];

const Home = () => {
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const maxDiscount = allProducts.reduce(
    (max, item) => Math.max(max, Number(item?.discountPercent || 0)),
    0
  );

  useEffect(() => {
    api.get('/products', { params: { sort: 'storefront' } }).then((res) => {
      if (res.data.success) {
        setAllProducts(sortStorefrontProducts(res.data.products));
      }
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const categoryTiles = useMemo(() => (
    QUICK_CATEGORY_TILES.map((tile) => {
      const matchedProduct =
        allProducts.find((item) => item.slug === tile.fallbackSlug) ||
        allProducts.find((item) => item.category === tile.id);
      return {
        ...tile,
        image: BOX_IMAGE_BY_SLUG[matchedProduct?.slug] || matchedProduct?.primaryImage || '',
      };
    })
  ), [allProducts]);

  const showcaseGroups = useMemo(() => {
    const usedIds = new Set();
    const groups = SHOWCASE_SECTIONS.map((section) => {
      const items = allProducts.filter((product) => section.categories.includes(product.category));
      items.forEach((product) => usedIds.add(product.id));
      const groupMaxDiscount = items.reduce(
        (max, item) => Math.max(max, Number(item?.discountPercent || 0)),
        0
      );
      return { ...section, items, groupMaxDiscount };
    }).filter((group) => group.items.length > 0);

    const remaining = allProducts.filter((product) => !usedIds.has(product.id));
    if (remaining.length > 0) {
      const remainingDiscount = remaining.reduce(
        (max, item) => Math.max(max, Number(item?.discountPercent || 0)),
        0
      );
      groups.push({
        id: 'more-hardware',
        eyebrow: 'NEW ADDITIONS',
        title: 'More Security Hardware',
        description: 'Latest additions to the Advait Teleservices lineup with 1-year warranty support.',
        to: '/shop',
        ctaLabel: 'Browse All',
        usableFor: [{ label: 'All Needs', Icon: GridColorIcon }],
        items: remaining,
        groupMaxDiscount: remainingDiscount,
      });
    }
    return groups;
  }, [allProducts]);

  return (
    <div className="space-y-12 sm:space-y-16 pb-20">
      
      {/* ============ GPS MAP HERO + PRODUCT TICKER ============ */}
      <div>
        <div className="home-campaign">
          <section className="tracking-hero" aria-labelledby="tracking-hero-title">
            <TrackingMapHero />
            <div className="tracking-hero__veil" aria-hidden="true" />

            <div className="tracking-hero__content">
              <h1 id="tracking-hero-title">Live tracking.<br /><span>Made simple.</span></h1>
              <p className="tracking-hero__description">Follow every vehicle in real time.</p>
              <div className="tracking-hero__actions">
                <Link to="/shop?category=gps" className="tracking-hero__primary">
                  <span className="tracking-hero__beacon" aria-hidden="true" />
                  <span>Explore GPS trackers</span>
                  <ArrowRight className="tracking-hero__arrow w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        </div>

        <ProductMarquee products={allProducts} />
      </div>

      {/* ============ QUICK CATEGORY STRIP ("Shop.") ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal" aria-labelledby="shop-strip-title">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5 sm:mb-6">
          <div>
            <div className="inline-flex flex-wrap items-center gap-2">
              <h2 id="shop-strip-title" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#172536]">
                Shop.
              </h2>
              {maxDiscount > 0 && (
                <span className="inline-flex items-center rounded-sm bg-[#cc0c39] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-[0_2px_6px_rgba(204,12,57,0.22)]">
                  Up to {maxDiscount}% OFF
                </span>
              )}
            </div>
            <p className="mt-1 text-xs sm:text-sm font-medium text-[#52677c]">
              Explore GPS trackers, dashcams, fuel sensors &amp; CCTV solutions by category.
            </p>
          </div>
          <Link
            to="/shop"
            className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-[#293d54] hover:text-[#385775] transition-colors"
          >
            <span>Browse all products</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 lg:grid-cols-6">
          {categoryTiles.map(({ id, label, to, tint, image, Icon }) => (
            <Link
              key={id}
              to={to}
              className={`group flex flex-col items-center rounded-[14px] border border-[#dce6f0] ${tint} px-2.5 py-3.5 sm:px-3.5 sm:py-5 text-center transition-all duration-200 hover:border-[#607f9b] hover:shadow-[0_0_0_1px_rgba(56,87,117,0.18),0_10px_22px_-12px_rgba(23,37,54,0.22)]`}
            >
              <span className="text-[11px] sm:text-xs font-bold text-[#172536] leading-tight line-clamp-1">
                {label}
              </span>
              <div className="my-2.5 sm:my-4 flex h-20 sm:h-28 w-full items-center justify-center overflow-hidden">
                {image ? (
                  <img
                    src={image}
                    alt={label}
                    loading="lazy"
                    className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <Icon className="h-7 w-7 text-[#607f9b]" aria-hidden="true" />
                )}
              </div>
              <span className="mt-auto inline-flex w-full items-center justify-center rounded-[8px] border border-[#d4e0eb] bg-white px-2 py-1.5 sm:py-2 text-[10.5px] sm:text-[11px] font-bold text-[#172536] transition-colors group-hover:border-[#293d54] group-hover:bg-[#293d54] group-hover:text-white">
                Details
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ============ CURATED SPLIT CATEGORY SHOWCASES ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8" aria-label="Product collections">
        {loading ? (
          <div className="space-y-6">
            {[0, 1].map((idx) => (
              <div key={idx} className="rounded-xl border border-[#dce6f0] bg-white p-5 sm:p-7">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
                  <div className="space-y-3">
                    <div className="h-4 w-28 rounded-sm bg-brand-100/60 animate-pulse" />
                    <div className="h-7 w-48 rounded-sm bg-brand-100/70 animate-pulse" />
                    <div className="h-12 w-full rounded-sm bg-brand-100/40 animate-pulse" />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-3">
                    {[0, 1, 2].map((cardIdx) => (
                      <div key={cardIdx} className="h-[250px] sm:h-[330px] rounded-xl bg-brand-100/35 animate-pulse" />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          showcaseGroups.map((group) => (
            <article
              key={group.id}
              className="relative overflow-hidden rounded-xl border border-[#c9d9ea] bg-[#eef4fa] shadow-[0_14px_30px_-24px_rgba(23,37,54,0.28)]"
            >
              <div className="grid grid-cols-1 gap-4 p-3 sm:gap-7 sm:p-6 lg:grid-cols-[270px_minmax(0,1fr)] lg:items-center lg:p-7 xl:grid-cols-[290px_minmax(0,1fr)]">
                {/* Left Editorial Column */}
                <div className="flex flex-col space-y-3.5 sm:space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#385775]">
                      {group.eyebrow}
                    </span>
                    {group.groupMaxDiscount > 0 && (
                      <span className="inline-flex items-center rounded-sm bg-[#cc0c39] px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide text-white">
                        Up to {group.groupMaxDiscount}% OFF
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#172536] leading-tight">
                      {group.title}
                    </h3>
                    <p className="mt-2 text-xs sm:text-[13.5px] leading-relaxed text-[#52677c]">
                      {group.description}
                    </p>
                  </div>

                  {group.usableFor?.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#60758b]">
                        Ideal for:
                      </span>
                      <div className="flex flex-nowrap gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:gap-1.5 sm:overflow-visible">
                        {group.usableFor.map(({ label, Icon }) => (
                          <span
                            key={label}
                            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-sm border border-[#d7e2ec] bg-white px-1.5 py-1 text-[9.5px] font-bold text-[#293d54] sm:px-2 sm:text-[10.5px]"
                          >
                            <Icon className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                            <span>{label}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-1">
                    <Link
                      to={group.to}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#293d54] bg-white px-3.5 py-2 text-xs font-bold text-[#293d54] transition-colors hover:bg-[#293d54] hover:text-white"
                    >
                      <span>{group.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                {/* Right Cards Grid */}
                <div
                  className={`grid min-w-0 grid-cols-2 gap-2.5 sm:gap-4 ${
                    group.items.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
                  }`}
                >
                  {group.items.map((product, idx) => (
                    <div
                      key={product.id}
                      className="product-card-enter compact-mobile-card min-w-0"
                      style={{ animationDelay: `${Math.min(idx, 3) * 55}ms` }}
                    >
                      <ProductCard product={product} />
                    </div>
                  ))}
                </div>
              </div>
            </article>
          ))
        )}

        <div className="pt-2 text-center reveal">
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#293d54] px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all duration-300 hover:bg-[#172536] hover:shadow-xl btn-press"
          >
            <span>View All Products in Shop</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="pt-2 reveal">
          <TalkToTeamCard />
        </div>
      </section>

      {/* ============ CONNECTED MOBILE VIEWS ============ */}
      <section className="w-full border-y border-[#d4e0eb] bg-[#e8eff6]" aria-labelledby="connected-views-title">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center lg:grid-cols-[1.12fr_0.88fr]">
            <div className="px-4 pt-6 pb-2 sm:px-8 sm:pt-8 lg:py-10 lg:pl-10 lg:pr-0">
              <img
                src="/banners/connected-mobile-views.webp"
                alt="Illustrative mobile views of fleet activity, live GPS tracking, and CCTV, shown with a GPS tracker and solar camera"
                loading="lazy"
                decoding="async"
                className="mx-auto block h-auto w-full max-w-[720px]"
              />
            </div>

            <div className="px-6 pt-3 pb-8 text-[#172536] sm:px-12 sm:pt-4 sm:pb-10 lg:px-10 lg:py-12 xl:pr-16">
              <h2 id="connected-views-title" className="max-w-[440px] text-3xl font-bold leading-[1.08] tracking-tight sm:text-5xl xl:text-[3.5rem]">
                Every route.<br />Every view.
              </h2>
              <p className="mt-3 max-w-[425px] text-xs leading-6 text-[#52677c] sm:mt-5 sm:text-base sm:leading-7">
                Follow vehicle movement and keep an eye on your spaces with GPS tracking and solar CCTV.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-8 sm:gap-3">
                {[
                  {
                    to: '/shop?category=gps',
                    label: 'GPS trackers',
                    Icon: MapPinColorIcon,
                    className: 'bg-[#293d54] text-white hover:bg-[#172536]',
                  },
                  {
                    to: '/shop?category=solar-cctv',
                    label: 'Solar CCTV',
                    Icon: CameraColorIcon,
                    className: 'border border-[#a9bed1] bg-white/75 text-[#293d54] hover:bg-white',
                  },
                ].map(({ to, label, Icon, className }) => (
                  <Link
                    key={to}
                    to={to}
                    className={`inline-flex min-h-8 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#385775] sm:min-h-11 sm:gap-2 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-sm ${className}`}
                  >
                    <Icon className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                    <span>{label}</span>
                    <ArrowRight className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};

export default Home;
