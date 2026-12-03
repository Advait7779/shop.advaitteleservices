import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/common/ProductCard';
import TalkToTeamCard from '../components/common/TalkToTeamCard';
import { shopCategoryLink } from '../data/productCategories';
import { sortStorefrontProducts } from '../utils/productCatalogOrder';
import { useProductCategories } from '../context/CategoryContext';
import { Grid2X2, MapPin, Radio, Fuel, UserRound, Camera, Sun, Video, ShieldCheck, Tag } from 'lucide-react';
import ThemeSelect from '../components/common/ThemeSelect';

const categoryIcons = {
  'gps': MapPin,
  'vehicle-gps': MapPin,
  'magnetic-trackers': Radio,
  'fuel-sensors': Fuel,
  'personal-gps': UserRound,
  'cctv': Camera,
  'solar-cctv': Sun,
  'dash-cameras': Video,
  'security-doors': ShieldCheck,
};

const Shop = () => {
  const { categories } = useProductCategories();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = (searchParams.get('search') || '').trim();
  const upcomingItem = (searchParams.get('upcoming') || '').trim();
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || '';
  const activeCategory = category === 'gps'
    ? { id: 'gps', label: 'GPS & Fuel Sensors' }
    : categories.find((item) => item.id === category);
  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const filterKey = `${category}|${searchQuery}|${sort}|${upcomingItem}`;
  const [pageState, setPageState] = useState({ filterKey, page: 1 });
  const activePage = pageState.filterKey === filterKey ? pageState.page : 1;
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const loadMoreRef = useRef(null);
  const loadRequestedRef = useRef(false);

  useEffect(() => {
    if (upcomingItem) {
      setProducts([]);
      setTotalCount(0);
      setHasNextPage(false);
      setLoadError(false);
      setLoading(false);
      setLoadingMore(false);
      return undefined;
    }
    const controller = new AbortController();
    const fetchProducts = async () => {
      try {
        setLoadError(false);
        if (activePage === 1) setLoading(true);
        else setLoadingMore(true);
        const useStorefrontOrder = !sort && !category && !searchQuery;
        const catalogSort = useStorefrontOrder ? 'storefront' : sort;
        const res = await api.get('/products', { params: {
          page: activePage, limit: 24,
          ...(category ? { category } : {}),
          ...(searchQuery ? { search: searchQuery } : {}),
          ...(catalogSort ? { sort: catalogSort } : {}),
        }, signal: controller.signal });
        if (res.data.success) {
          setTotalCount(res.data.totalCount);
          setProducts((previous) => {
            let nextProducts = res.data.products;
            if (activePage > 1) {
              const seen = new Set(previous.map((product) => product.id));
              nextProducts = [...previous, ...nextProducts.filter((product) => !seen.has(product.id))];
            }
            return useStorefrontOrder ? sortStorefrontProducts(nextProducts) : nextProducts;
          });
          setHasNextPage(res.data.hasNextPage);
        }
      } catch (err) {
        if (err.code !== 'ERR_CANCELED') {
          console.error('Failed to load shop products:', err);
          setHasNextPage(false);
          setLoadError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setLoadingMore(false);
          loadRequestedRef.current = false;
        }
      }
    };

    fetchProducts();
    return () => controller.abort();
  }, [activePage, retryKey, searchQuery, category, sort, upcomingItem]);

  const updateSort = (event) => {
    const next = new URLSearchParams(searchParams);
    if (event.target.value) next.set('sort', event.target.value);
    else next.delete('sort');
    setSearchParams(next);
  };

  useEffect(() => {
    if (!hasNextPage || loading || loadingMore || !loadMoreRef.current) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !loadRequestedRef.current) {
        loadRequestedRef.current = true;
        setPageState((current) => ({
          filterKey,
          page: (current.filterKey === filterKey ? current.page : 1) + 1,
        }));
      }
    }, { rootMargin: '400px' });
    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasNextPage, loading, loadingMore, filterKey]);

  return (
    <div className="mx-auto grid w-full max-w-[1536px] min-w-0 grid-cols-[minmax(0,1fr)] gap-6 px-4 pb-20 pt-20 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-8">
      <aside aria-label="Product categories" className="hidden min-w-0 self-start rounded-xl border border-[#dce5ee] bg-white p-4 lg:sticky lg:top-20 lg:block">
        <h1 className="mb-4 text-lg font-semibold text-[#172536]">Product Categories</h1>
        <nav className="flex w-full min-w-0 gap-2 overflow-x-auto overscroll-x-contain pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
          <Link to="/shop" className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors lg:w-full ${!category ? 'bg-[#eaf0f6] text-[#385775]' : 'text-gray-600 hover:bg-[#f6f8fb]'}`}>
            <Grid2X2 className="h-4 w-4" aria-hidden="true" />All Products
          </Link>
          {categories.map((item) => {
            const Icon = categoryIcons[item.id] || Tag;
            return <Link key={item.id} to={shopCategoryLink(item.id)} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors lg:w-full ${category === item.id ? 'bg-[#eaf0f6] text-[#385775]' : 'text-gray-600 hover:bg-[#f6f8fb]'}`}>
              <Icon className="h-4 w-4" aria-hidden="true" />{item.label}
            </Link>;
          })}
        </nav>
      </aside>

      <section aria-label="Products" className="min-w-0">
        <div className="mb-4 sm:mb-6 flex items-center justify-between gap-2 sm:gap-3 rounded-xl border border-[#dce5ee] bg-white px-3.5 py-2.5 sm:px-5 sm:py-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm text-gray-600 truncate">
              {upcomingItem
                ? `${upcomingItem} — Product Details Coming Soon`
                : loading
                  ? 'Loading products...'
                  : `Showing ${totalCount} ${totalCount === 1 ? 'product' : 'products'}${activeCategory ? ` in ${activeCategory.label}` : ''}`}
            </p>
            {searchQuery && !upcomingItem && <p className="mt-1 text-xs text-[#385775] truncate">Search: {searchQuery}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 text-xs font-semibold text-gray-600">
            <span>Sort:</span>
            <ThemeSelect
              value={sort}
              onChange={updateSort}
              options={[
                { value: '', label: 'Default' },
                { value: 'price-asc', label: 'Price: Low to High' },
                { value: 'price-desc', label: 'Price: High to Low' },
                { value: 'name-asc', label: 'Name: A to Z' },
              ]}
              className="w-32 sm:w-44"
              dropdownClassName="!left-auto min-w-44"
            />
          </div>
        </div>
        {loading ? (
          <div className="grid min-w-0 grid-cols-2 gap-2.5 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-[260px] sm:h-[360px] bg-brand-100/30 rounded-2xl animate-pulse"></div>
            ))}
          </div>
        ) : loadError && products.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 p-8">
            <p className="text-sm text-gray-700">Products could not be loaded.</p>
            <button type="button" onClick={() => setRetryKey((key) => key + 1)} className="mt-3 text-sm font-semibold text-brand-700 underline">Try again</button>
          </div>
        ) : upcomingItem || products.length === 0 ? (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#dce6f0] bg-white p-6 sm:p-8 text-center">
              <p className="text-base sm:text-lg font-bold text-[#172536]">
                {upcomingItem || activeCategory?.label || 'Upcoming Product'} — Details Coming Soon
              </p>
              <p className="mt-2 text-xs sm:text-sm text-[#52677c] max-w-xl mx-auto">
                {searchQuery
                  ? 'No listed products match this search filter yet.'
                  : 'We are finalizing full specifications, photos, and online pricing for this range. Enter your mobile number below or view our active products in Shop.'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                {activeCategory && upcomingItem && (
                  <Link
                    to={shopCategoryLink(activeCategory.id)}
                    className="inline-flex items-center rounded-lg border border-[#c3d2e0] px-4 py-2 text-xs font-bold text-[#293d54] hover:bg-[#f5f8fb]"
                  >
                    View {activeCategory.label}
                  </Link>
                )}
                <Link
                  to="/shop"
                  className="inline-flex items-center rounded-lg bg-[#293d54] px-4 py-2 text-xs font-bold text-white hover:bg-[#172536]"
                >
                  Browse All Products
                </Link>
              </div>
            </div>
            <TalkToTeamCard productTitle={upcomingItem || activeCategory?.label || ''} />
          </div>
        ) : (
          <div className="grid min-w-0 grid-cols-2 gap-2.5 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product, idx) => (
              <div
                key={product.id}
                className="product-card-enter compact-mobile-card min-w-0"
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}
        <div ref={loadMoreRef} className="h-px" aria-hidden="true" />
        {loadError && products.length > 0 && (
          <button type="button" onClick={() => setRetryKey((key) => key + 1)} className="mx-auto mt-6 block text-sm font-semibold text-brand-700 underline">Load more products</button>
        )}
      </section>
    </div>
  );
};

export default Shop;
