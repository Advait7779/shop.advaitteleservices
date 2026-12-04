import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/common/ProductCard';
import TrackingMapHero from '../components/common/TrackingMapHero';
import ProductMarquee from '../components/common/ProductMarquee';
import TalkToTeamCard from '../components/common/TalkToTeamCard';
import { sortStorefrontProducts } from '../utils/productCatalogOrder';
import { MapPin, Camera, ArrowRight } from 'lucide-react';

const HOME_PRODUCT_LIMIT = 9;

const Home = () => {
  const [allProducts, setAllProducts] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/products', { params: { sort: 'storefront' } }).then((res) => {
      if (res.data.success) {
        const sorted = sortStorefrontProducts(res.data.products);
        setAllProducts(sorted);
        setProducts(sorted.slice(0, HOME_PRODUCT_LIMIT));
      }
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-14 sm:space-y-20 pb-20">
      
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

      {/* ============ PRODUCTS GRID ============ */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 reveal">
          <span className="text-xs font-bold uppercase tracking-widest text-[#385775]">
            OUR CATALOG
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-gray-900 mt-4 tracking-tight">
            GPS & Telematics Hardware For Vehicles & Fleets.
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-5 lg:grid-cols-3">
            {Array.from({ length: HOME_PRODUCT_LIMIT }, (_, i) => (
              <div key={i} className="h-[260px] sm:h-[360px] bg-brand-100/30 rounded-2xl animate-pulse"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-5 lg:grid-cols-3">
            {products.map((product, idx) => (
              <div
                key={product.id}
                className="product-card-enter compact-mobile-card min-w-0"
                style={{ animationDelay: `${Math.min(idx, 5) * 60}ms` }}
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 text-center reveal">
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#385775] px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all duration-300 hover:bg-[#293d54] hover:shadow-xl btn-press"
          >
            <span>View All Products in Shop</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 reveal">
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
                    Icon: MapPin,
                    className: 'bg-[#293d54] text-white hover:bg-[#172536]',
                  },
                  {
                    to: '/shop?category=solar-cctv',
                    label: 'Solar CCTV',
                    Icon: Camera,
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
