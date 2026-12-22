import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { formatMoney } from '../utils/money';
import { companyName } from '../utils/branding';
import { getOnSiteSetupMessage, getProductDelivery } from '../utils/productDelivery';
import { useCart } from '../context/CartContext';
import {
  ShoppingCart, ShieldCheck, Check, Truck,
  Plus, Minus, Star, BatteryCharging
} from 'lucide-react';
import { SignalColorIcon, ShieldColorIcon, CarColorIcon } from '../components/common/ColorIcons';
import ThemeSelect from '../components/common/ThemeSelect';
import SimOptionSelector from '../components/common/SimOptionSelector';
import ProductReviewsSection from '../components/common/ProductReviewsSection';
import RelatedProducts from '../components/common/RelatedProducts';
import TalkToTeamCard from '../components/common/TalkToTeamCard';
import {
  isGpsProduct,
  SIM_OPTIONS,
  formatPlanSelection,
  formatSpecLabel,
  getPlanOptionHeading,
} from '../utils/productOptions';

const CATEGORY_BADGES = {
  'vehicle-gps': 'Vehicle GPS Tracker',
  'magnetic-trackers': 'Magnetic GPS Tracker',
  'personal-gps': 'Personal GPS Tracker',
  'fuel-sensors': 'Fuel Telemetry Sensor',
  'cctv': 'CCTV Surveillance',
  'solar-cctv': 'Solar 4G Security Camera',
  'dash-cameras': 'Dashcam',
  'security-doors': 'Security Door',
};

const buildQuickHighlights = (product) => {
  const specs = product?.specs || {};
  return [
    { icon: BatteryCharging, iconClass: 'h-4 w-4 text-emerald-500 fill-emerald-500/20 shrink-0 mt-0.5', label: 'Power / Battery', value: specs.battery || specs.powerSupply },
    { icon: SignalColorIcon, iconClass: 'h-[18px] w-[18px] shrink-0 mt-0.5', label: 'Connectivity', value: specs.connectivity },
    { icon: ShieldColorIcon, iconClass: 'h-[18px] w-[18px] shrink-0 mt-0.5', label: 'Build & Rating', value: specs.waterproof || specs.warranty },
    { icon: CarColorIcon, iconClass: 'h-[18px] w-[18px] shrink-0 mt-0.5', label: 'Compatibility', value: specs.compatibility },
  ].filter((item) => Boolean(item.value && String(item.value).trim()));
};

const buildMobileFeatureHighlights = (product) => {
  const fromFeatures = (product?.features || [])
    .map((entry) => String(entry || '').split(':')[0].trim())
    .filter(Boolean);
  if (fromFeatures.length > 0) return fromFeatures.slice(0, 3);
  return buildQuickHighlights(product).map((item) => item.value).slice(0, 3);
};

const getProductBadgeLabel = (product) => {
  if (product.slug === '4g-ai-gps-dashcam') return '4G AI GPS Dashcam';
  if (product.slug === 'simple-dashcam') return 'HD Car Dashcam';
  if (product.slug?.includes('8ch')) return 'Complete 8CH CCTV Setup';
  if (product.slug?.includes('cctv-kit')) return 'Complete 4CH CCTV Setup';
  return CATEGORY_BADGES[product.category] || companyName;
};

const SpecsTable = ({ entries }) => (
  <div className="border border-gray-200 rounded-xl overflow-x-auto max-w-2xl">
    <table className="w-full text-sm text-left">
      <tbody>
        {entries.map(([key, val], idx) => (
          <tr key={key} className={idx % 2 === 0 ? 'bg-brand-50/30' : 'bg-white'}>
            <td className="py-3 px-4 font-semibold text-gray-700 w-2/5">{formatSpecLabel(key)}</td>
            <td className="py-3 px-4 text-gray-600 break-words">{String(val)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const ProductDetails = () => {
  const { slug } = useParams();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState('1 Year');
  const [selectedSim, setSelectedSim] = useState('Without SIM');
  const [activeImage, setActiveImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [cartStatus, setCartStatus] = useState('idle');

  useEffect(() => {
    const controller = new AbortController();
    setProduct(null);
    setLoading(true);
    setLoadError('');
    setCartStatus('idle');
    setQuantity(1);
    setSelectedSim('Without SIM');
    const fetchProduct = async () => {
      try {
        const res = await api.get(`/products/${slug}`, { signal: controller.signal });
        if (!controller.signal.aborted && res.data.success) {
          const item = res.data.product;
          setProduct(item);
          setSelectedPlan(item.planOptions?.[0] || '1 Year');
          setActiveImage(item.primaryImage || '');
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setLoadError(err.response?.status === 404 ? 'Product Not Found' : 'Could not load this product. Please try again.');
          console.error('Failed to load product details:', err);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    fetchProduct();
    return () => controller.abort();
  }, [slug, retryKey]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 pt-28 pb-20 text-center">
        <div className="w-12 h-12 border-4 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-sm font-semibold text-gray-500 mt-4">Loading product details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 pt-28 pb-20 text-center">
        <h2 className="text-xl font-bold text-gray-800">{loadError || 'Product Not Found'}</h2>
        {loadError && loadError !== 'Product Not Found' && <button type="button" onClick={() => setRetryKey((key) => key + 1)} className="mt-4 mr-3 rounded-xl border border-brand-300 px-5 py-2.5 text-xs font-bold text-[#385775]">Try Again</button>}
        <Link to="/shop" className="mt-4 inline-block px-5 py-2.5 bg-[#385775] text-white text-xs font-bold rounded-xl btn-press">Back to Shop</Link>
      </div>
    );
  }

  const showSimSelector = product.supportsSimOptions ?? isGpsProduct(product);
  const effectivePlan = showSimSelector
    ? formatPlanSelection(selectedPlan, selectedSim)
    : selectedPlan;

  const gallery = Array.from(
    new Set([product.primaryImage, ...(product.galleryImages || [])].filter(Boolean))
  );
  const specEntries = product.specs
    ? Object.entries(product.specs).filter(([, val]) => val !== null && val !== undefined && String(val).trim() !== '')
    : [];
  const highlights = buildQuickHighlights(product);
  const mobileHighlights = buildMobileFeatureHighlights(product);
  const productBadge = getProductBadgeLabel(product);
  const delivery = getProductDelivery(product);
  const setupMessage = getOnSiteSetupMessage(product);

  const handleAddToCart = async () => {
    if (cartStatus !== 'idle' || product.inStock === false) return;
    setCartStatus('adding');
    const added = await addToCart(product, effectivePlan, quantity);
    if (!added) {
      setCartStatus('idle');
    } else {
      setCartStatus('added');
      setTimeout(() => setCartStatus('idle'), 1200);
    }
  };

  const handleReviewSubmitted = (payload) => {
    setProduct((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        rating: payload.rating,
        reviewCount: payload.reviewCount,
        ratingBreakdown: payload.ratingBreakdown || prev.ratingBreakdown,
        reviews: [payload.review, ...(prev.reviews || [])],
      };
    });
  };

  const tabs = [
    { key: 'description', label: 'Description & Features' },
    { key: 'specs', label: 'Technical Specifications' },
    { key: 'manufacturer', label: 'Manufacturer & Warranty' },
    { key: 'whatsInBox', label: "What's in the Box" },
  ];

  const manufacturer = product.manufacturerInfo || {};
  const hasMultiplePlans = (product.planOptions || []).length > 1;
  const sideBySidePlanAndQty = !showSimSelector && hasMultiplePlans;

  const planSelector = hasMultiplePlans && (
    <div>
      <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-2">
        {getPlanOptionHeading(product.planOptions)}:
      </label>
      <ThemeSelect
        value={selectedPlan}
        onChange={(e) => setSelectedPlan(e.target.value)}
        options={(product.planOptions || []).map((opt) => ({
          value: opt,
          label: opt,
        }))}
        className="!block w-full sm:w-72"
      />
    </div>
  );

  const quantityStepper = (
    <div className="flex w-fit shrink-0 items-center border border-gray-300 rounded-xl overflow-hidden bg-white h-[34px] sm:h-auto">
      <button
        type="button"
        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
        aria-label="Decrease quantity"
        className="flex h-full items-center justify-center px-3.5 sm:px-4 sm:py-3 text-gray-600 hover:bg-brand-50 transition-colors duration-150"
      >
        <Minus className="w-4 h-4" />
      </button>
      <span className="flex h-full w-11 sm:w-14 items-center justify-center text-sm font-bold text-gray-800 border-x border-gray-200">{quantity}</span>
      <button
        type="button"
        onClick={() => setQuantity((q) => q + 1)}
        aria-label="Increase quantity"
        className="flex h-full items-center justify-center px-3.5 sm:px-4 sm:py-3 text-gray-600 hover:bg-brand-50 transition-colors duration-150"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );

  const renderAddToCartButton = (widthClass) => (
    <button
      type="button"
      onClick={handleAddToCart}
      disabled={cartStatus !== 'idle' || product.inStock === false}
      className={`flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 sm:px-6 py-3 text-sm font-bold uppercase tracking-wide transition-all duration-300 btn-press ${widthClass} ${
        cartStatus !== 'idle'
          ? 'bg-brand-600 text-white shadow-lg'
          : 'bg-[#385775] hover:bg-[#293d54] text-white shadow-sm hover:shadow-lg'
      }`}
    >
      {product.inStock === false ? 'Out of Stock' : cartStatus === 'adding' ? (
        <><ShoppingCart className="w-4 h-4" /><span>Adding to Cart...</span></>
      ) : cartStatus === 'added' ? (
        <><Check className="w-4 h-4" /><span>Added to Cart!</span></>
      ) : (
        <><ShoppingCart className="w-4 h-4" /><span>ADD TO CART</span></>
      )}
    </button>
  );

  return (
    <div className="min-w-0 space-y-4 lg:space-y-6 pb-20">
      {/* Slim breadcrumb bar on page */}
      <nav aria-label="Breadcrumb" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 flex items-center gap-2 text-xs font-medium">
        <Link to="/" className="text-[#607f9b] hover:text-[#293d54] transition-colors duration-200">Home</Link>
        <span className="text-gray-400" aria-hidden="true">&gt;</span>
        <Link to="/shop" className="text-[#607f9b] hover:text-[#293d54] transition-colors duration-200">Shop</Link>
        <span className="text-gray-400" aria-hidden="true">&gt;</span>
        <span className="text-[#172536] font-semibold truncate max-w-[240px]">{product.title}</span>
      </nav>

      {/* ========== MAIN PRODUCT LAYOUT ========== */}
      <section className="max-w-7xl min-w-0 mx-auto px-4 sm:px-6 lg:px-8">
        {/* Mobile-only compact title & 3 horizontal feature highlights above image */}
        <div className="mb-3 lg:hidden">
          <p className="text-base font-extrabold text-gray-900 tracking-tight leading-snug">
            {product.title}
          </p>
          {mobileHighlights.length > 0 && (
            <ul className="mt-1.5 flex items-center gap-3 overflow-x-auto overscroll-x-contain pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {mobileHighlights.map((point) => (
                <li key={point} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11.5px] font-medium text-[#293d54]">
                  <Check className="h-3.5 w-3.5 text-[#385775] shrink-0" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] lg:grid-cols-12 gap-8 lg:gap-12">
          {/* LEFT: Vertical Side Thumbnails + Main Featured Viewer */}
          <div className="min-w-0 lg:col-span-6 reveal-left">
            <div className="lg:sticky lg:top-20 flex flex-col-reverse sm:flex-row gap-3.5 items-stretch sm:items-start">
              {gallery.length > 0 && (
                <div
                  className="flex sm:flex-col gap-2.5 shrink-0 justify-center sm:justify-start flex-wrap sm:flex-nowrap"
                  role="group"
                  aria-label="Product image views"
                >
                  {gallery.slice(0, 4).map((img, index) => {
                    const selected = (activeImage || product.primaryImage) === img;
                    return (
                      <button
                        key={img}
                        type="button"
                        onClick={() => setActiveImage(img)}
                        onMouseEnter={() => setActiveImage(img)}
                        aria-label={`View ${index + 1} of ${product.title}`}
                        aria-pressed={selected}
                        className={`h-16 w-16 sm:h-[74px] sm:w-[74px] rounded-xl bg-white p-1 overflow-hidden transition-all duration-200 shrink-0 ${
                          selected
                            ? 'border-2 border-[#385775] ring-2 ring-[#385775]/15 shadow-xs'
                            : 'border border-[#d7e2ec] opacity-80 hover:opacity-100 hover:border-[#7da0c0]'
                        }`}
                      >
                        <img
                          src={img}
                          alt={`${product.title} thumbnail ${index + 1}`}
                          className="h-full w-full object-contain rounded-lg"
                        />
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex-1 min-w-0 aspect-square flex items-center justify-center rounded-2xl border border-[#d7e2ec] bg-white p-3 sm:p-5 overflow-hidden shadow-xs">
                <img
                  src={activeImage || product.primaryImage}
                  alt={product.title}
                  className="h-full w-full max-h-[460px] object-contain"
                />
              </div>
            </div>
          </div>

          {/* RIGHT: Info & Buying Controls */}
          <div className="min-w-0 lg:col-span-6 space-y-6 reveal-right">
            {/* Status & Rating Header */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-brand-800 bg-brand-100 px-2.5 py-0.5 rounded-sm">
                  {productBadge}
                </span>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-sm flex items-center gap-1">
                  <Check className="w-3 h-3" /> In Stock &amp; Ready to Dispatch
                </span>
              </div>

              {Number(product.rating) > 0 && (
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-1.5 rounded-sm border border-gray-200 bg-white px-3 py-1 text-xs font-bold text-gray-800 hover:border-[#385775] transition-colors"
                >
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span>{Number(product.rating).toFixed(1)}</span>
                  <span className="font-medium text-[#385775]">
                    ({product.reviewCount || product.reviews?.length || 0} reviews)
                  </span>
                </a>
              )}
            </div>

            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight leading-tight">
                {product.title}
              </h1>
              <p className="mt-2.5 text-sm text-gray-600 leading-relaxed max-w-2xl">
                {product.subtitle || product.description}
              </p>
            </div>

            {/* Pricing */}
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-4 border-y border-gray-100">
              <span className="text-3xl font-extrabold text-[#293d54] tracking-tight">
                ₹{formatMoney(product.sellingPrice)}
              </span>
              <span className="text-sm text-gray-500">/-</span>
              {product.originalPrice > product.sellingPrice && (
                <>
                  <span className="text-sm text-gray-400 line-through">₹{formatMoney(product.originalPrice)}/-</span>
                  <span className="px-2 py-0.5 rounded-sm bg-[#cc0c39] text-white text-[11px] font-extrabold shadow-[0_2px_6px_rgba(204,12,57,0.22)]">
                    {product.discountPercent}% OFF
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-[#fef08a] border border-[#facc15] text-[#172536] text-[11px] font-extrabold">
                    Save ₹{formatMoney(product.originalPrice - product.sellingPrice)}
                  </span>
                </>
              )}
              <span className="text-[11px] font-medium text-gray-500 ml-auto">
                {product.specs?.taxCode || 'Inclusive of all taxes'}
              </span>
            </div>

            {/* At-a-Glance Highlights */}
            {highlights.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {highlights.map(({ icon: Icon, iconClass, label, value }) => (
                  <div
                    key={label}
                    className="flex items-start gap-2.5 rounded-xl border border-[#dce5ee] bg-[#f8fbfd] px-3.5 py-2.5"
                  >
                    <Icon className={iconClass} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{label}</p>
                      <p className="text-xs font-semibold text-gray-800 leading-snug mt-0.5">{value}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Plan + Quantity + Add to Cart */}
            {sideBySidePlanAndQty ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start gap-3 sm:block">
                  <div className="min-w-0 flex-1 sm:flex-none">{planSelector}</div>
                  <div className="shrink-0 sm:hidden">
                    <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-2">
                      Qty:
                    </label>
                    {quantityStepper}
                  </div>
                </div>
                <div className="flex flex-row items-center gap-3 sm:gap-4">
                  <div className="hidden sm:block shrink-0">{quantityStepper}</div>
                  <div className="min-w-0 flex-1">{renderAddToCartButton('sm:w-1/2 sm:min-w-fit')}</div>
                </div>
              </div>
            ) : (
              <>
                {planSelector}

                {/* GPS SIM Selector — Shown Strictly for GPS Tracking Devices */}
                {showSimSelector && (
                  <SimOptionSelector
                    selectedSim={selectedSim}
                    onChange={setSelectedSim}
                    options={product.simOptions?.length ? product.simOptions : SIM_OPTIONS}
                  />
                )}

                <div className="flex flex-row items-center gap-3 sm:gap-4">
                  {quantityStepper}
                  <div className="min-w-0 flex-1">{renderAddToCartButton('sm:w-1/2 sm:min-w-fit')}</div>
                </div>
              </>
            )}

            {/* Trust Micro-Badges */}
            <div className="flex flex-wrap gap-6 pt-2 text-xs text-gray-500">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-brand-700" />
                <span>{manufacturer.warranty || '1 Year Warranty'}</span>
              </div>
              {delivery !== 'on-site-setup' && (
                <Link to="/shipping" className="flex items-center gap-1.5 hover:underline">
                  <Truck className="w-4 h-4 shrink-0 text-brand-700" />
                  <span>{delivery === 'free-shipping' ? 'Free shipping' : 'Shipping details'}</span>
                </Link>
              )}
              {setupMessage && <p className="leading-relaxed">{setupMessage}</p>}
            </div>

            {/* Product Query / Team Callback Card */}
            <TalkToTeamCard
              variant="compact"
              productTitle={product.title}
              productSlug={product.slug}
            />
          </div>
        </div>
      </section>

      {/* ========== PRODUCT DETAILS & SPECS TABS ========== */}
      <section className="max-w-7xl min-w-0 mx-auto px-4 sm:px-6 lg:px-8 reveal">
        <div className="flex w-full min-w-0 flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain border-b border-gray-200 mb-8 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:overflow-visible">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`shrink-0 whitespace-nowrap py-2.5 px-3 sm:py-3 sm:px-5 text-[11px] sm:text-xs font-bold uppercase tracking-wider border-b-2 transition-all duration-200 ${
                activeTab === tab.key
                  ? 'border-[#385775] text-[#385775]'
                  : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="max-w-4xl" key={activeTab} style={{ animation: 'fadeInUp 0.35s cubic-bezier(0.16,1,0.3,1) both' }}>
          {activeTab === 'description' && (
            <div className="space-y-8">
              <div>
                <h2 className="text-base font-bold text-gray-900 mb-3">Product Overview</h2>
                <p className="text-sm text-gray-600 leading-relaxed">{product.description}</p>
              </div>

              {product.features?.length > 0 && (
                <div>
                  <h2 className="text-base font-bold text-gray-900 mb-4">Key Features &amp; Capabilities</h2>
                  <ul className="space-y-3">
                    {product.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-sm text-gray-700">
                        <div className="w-5 h-5 rounded-full bg-brand-100 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3 h-3 text-brand-700" />
                        </div>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {specEntries.length > 0 && (
                <div>
                  <h2 className="text-base font-bold text-gray-900 mb-4">Key Specifications</h2>
                  <SpecsTable entries={specEntries} />
                </div>
              )}
            </div>
          )}

          {activeTab === 'specs' && (
            <div>
              <h2 className="text-base font-bold text-gray-900 mb-4">Complete Technical Specifications</h2>
              {specEntries.length > 0 ? (
                <SpecsTable entries={specEntries} />
              ) : (
                <p className="text-sm text-gray-500">Detailed hardware specifications are provided in the box manual.</p>
              )}
            </div>
          )}

          {activeTab === 'manufacturer' && (
            <div className="space-y-3 text-sm text-gray-700 max-w-lg">
              <p><strong>Brand:</strong> {manufacturer.brand || companyName}</p>
              <p><strong>Country of Origin:</strong> {manufacturer.countryOfOrigin || 'India'}</p>
              <p><strong>Warranty:</strong> {manufacturer.warranty || '1 Year Full Replacement Guarantee'}</p>
              <p><strong>Support Helpline:</strong> {(manufacturer.supportContact || '+91 82829 82829 / sales@advaitteleservices.com').replace(/^0?82829\s*82829/, '+91 82829 82829')}</p>
              <p><strong>Head Office:</strong> Office No.522, 5th Floor, Amanora Chambers, Amanora Town Centre East Block, Pune 411028</p>
            </div>
          )}

          {activeTab === 'whatsInBox' && (
            <div>
              <h2 className="text-base font-bold text-gray-900 mb-4">Package Contents</h2>
              {product.whatsInBox?.length > 0 ? (
                <ul className="space-y-2.5 text-sm text-gray-700 max-w-lg">
                  {product.whatsInBox.map((item, idx) => (
                    <li key={idx} className="flex items-center gap-3">
                      <div className="w-5 h-5 rounded-full bg-brand-100 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 text-brand-700" />
                      </div>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">Standard Advait device unit, accessories, and warranty card.</p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ========== HUMANIZED RATINGS & CUSTOMER REVIEWS ========== */}
      <ProductReviewsSection
        key={product.slug}
        productSlug={product.slug}
        rating={product.rating}
        reviewCount={product.reviewCount}
        ratingBreakdown={product.ratingBreakdown}
        reviews={product.reviews || []}
        onReviewSubmitted={handleReviewSubmitted}
      />

      <RelatedProducts key={product.id} productId={product.id} category={product.category} />
    </div>
  );
};

export default ProductDetails;
