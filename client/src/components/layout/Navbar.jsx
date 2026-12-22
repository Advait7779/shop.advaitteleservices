import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import {
  shopCategoryLink,
  headerNavMenus,
  BUILT_IN_HEADER_CATEGORY_IDS,
} from '../../data/productCategories';
import { useProductCategories } from '../../context/CategoryContext';
import { 
  ShoppingCart, User, LogOut, ChevronDown
} from 'lucide-react';
import { MapPinColorIcon, PhoneColorIcon, MailColorIcon } from '../common/ColorIcons';

const accountInitials = (fullName) => {
  const names = (fullName || '').trim().split(/\s+/).filter(Boolean);
  if (!names.length) return 'U';
  return `${names[0][0]}${names.length > 1 ? names[names.length - 1][0] : ''}`.toLocaleUpperCase();
};

const Navbar = () => {
  const { user, isAuthenticated, logout, openAuthModal } = useAuth();
  const { categories } = useProductCategories();
  const extraCustomCategories = categories
    .filter((cat) => !BUILT_IN_HEADER_CATEGORY_IDS.has(cat.id))
    .map((cat) => ({ ...cat, to: shopCategoryLink(cat.id), items: cat.items || [] }));
  const navMenus = [...headerNavMenus, ...extraCustomCategories];
  const mainCategories = navMenus.slice(0, 5);
  const moreCategories = navMenus.slice(5);
  const mobileCategoryLinks = [
    { id: 'all', label: 'All Products', to: '/shop' },
    ...navMenus.map((menu) => ({
      id: menu.id,
      label: menu.label,
      to: menu.to || shopCategoryLink(menu.id),
    })),
  ];
  const { itemCount, showToast } = useCart();
  const location = useLocation();
  const activeShopCategory = location.pathname === '/shop' ? new URLSearchParams(location.search).get('category') || 'all' : null;
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [openCategory, setOpenCategory] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const headerRef = useRef(null);
  const signOutDialogRef = useRef(null);
  const initials = accountInitials(user?.fullName);

  const requestSignOut = () => {
    setUserDropdownOpen(false);
    setShowSignOutConfirm(true);
  };

  const confirmSignOut = async () => {
    try {
      await logout();
      setShowSignOutConfirm(false);
    } catch {
      showToast('Could not sign out. Please try again.', 'error');
    }
  };

  useEffect(() => {
    setUserDropdownOpen(false);
    setOpenCategory(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    let rafId = 0;
    const syncHeaderScroll = () => {
      rafId = 0;
      const y = window.scrollY || 0;
      setScrolled(y > 20);

      const headerEl = headerRef.current;
      if (!headerEl) return;

      const isDesktop = window.innerWidth >= 1024;
      if (isDesktop || userDropdownOpen) {
        headerEl.style.transform = '';
        return;
      }

      const maxCollapse = window.innerWidth >= 640 ? 97 : 93;
      const offset = Math.min(Math.max(y, 0), maxCollapse);
      headerEl.style.transform = `translate3d(0, -${offset}px, 0)`;
    };

    const onScrollOrResize = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncHeaderScroll);
    };

    const onEscape = (event) => {
      if (event.key === 'Escape') {
        setUserDropdownOpen(false);
        setOpenCategory(null);
        setShowSignOutConfirm(false);
      }
    };

    syncHeaderScroll();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    document.addEventListener('keydown', onEscape);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      document.removeEventListener('keydown', onEscape);
    };
  }, [userDropdownOpen]);

  useEffect(() => {
    if (!showSignOutConfirm) return undefined;
    const buttons = signOutDialogRef.current?.querySelectorAll('button');
    const first = buttons?.[0];
    const last = buttons?.[buttons.length - 1];
    first?.focus();
    const keepFocusInside = (event) => {
      if (event.key !== 'Tab' || !first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', keepFocusInside);
    return () => document.removeEventListener('keydown', keepFocusInside);
  }, [showSignOutConfirm]);

  return (
    <>
    <header
      ref={headerRef}
      className={`fixed inset-x-0 top-0 z-40 w-full text-white transition-shadow duration-200 will-change-transform ${
        scrolled
          ? 'shadow-[0_6px_20px_rgba(11,20,30,0.52),0_2px_6px_rgba(11,20,30,0.38)]'
          : 'shadow-[0_4px_14px_rgba(11,20,30,0.42),0_2px_4px_rgba(11,20,30,0.28)]'
      }`}
    >
      {/* Slim Upper Header Bar */}
      <div className="border-b border-white/10 bg-[#172536] text-[12px] sm:text-[13.5px] lg:text-[14px] text-brand-100">
        <div className="flex h-8 sm:h-9 items-center justify-between gap-2 px-3 sm:px-6 xl:px-9">
          <p className="flex min-w-0 items-center gap-1.5 font-medium text-white/95 truncate">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#ffd814]" aria-hidden="true" />
            <span className="truncate sm:hidden">1-Yr Warranty</span>
            <span className="hidden truncate sm:inline">1-Year Replacement Warranty &bull; Pan-India Express Dispatch</span>
          </p>
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-4">
            <a
              href="tel:+918282982829"
              className="inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-white hover:text-brand-200 transition-colors"
            >
              <PhoneColorIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>+91 82829 82829</span>
            </a>
            <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
            <a
              href="mailto:sales@advaitteleservices.com"
              aria-label="Email sales@advaitteleservices.com"
              className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-brand-100 hover:text-white transition-colors"
            >
              <MailColorIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">Mail</span>
              <span className="hidden sm:inline">sales@advaitteleservices.com</span>
            </a>
          </div>
        </div>
      </div>

      <div className="bg-[#293d54]">
        <div className="flex h-[60px] items-center justify-between gap-2 px-3 sm:px-6 lg:h-[66px] lg:gap-2.5 xl:gap-4 xl:px-9">
          {/* Brand at the left of the main header */}
          <Link to="/" className="group flex shrink-0 items-center gap-2 lg:gap-2.5">
            <img 
              src="/logo.png" 
              alt=""
              className="h-8 w-8 shrink-0 object-contain transition-transform duration-200 group-hover:scale-105 sm:h-9 sm:w-9"
            />
            <div>
              <span className="block whitespace-nowrap text-[clamp(12px,3.3vw,15px)] font-extrabold uppercase leading-tight tracking-tight text-white drop-shadow-sm sm:text-base xl:text-[17px]">Advait Teleservices</span>
              <span className="block text-[9px] font-bold uppercase tracking-[0.1em] text-brand-200 sm:text-[10px]">Pvt. Ltd.</span>
            </div>
          </Link>

          <nav aria-label="Product categories" className="hidden h-full min-w-0 flex-1 items-stretch justify-center gap-0.5 lg:flex xl:gap-3 2xl:gap-5">
            <Link
              to="/shop"
              className={`flex h-9 shrink-0 items-center self-center whitespace-nowrap rounded-md px-1.5 xl:px-2 text-[12px] font-semibold uppercase hover:bg-white/10 xl:text-[14px] xl:tracking-wide ${location.pathname === '/shop' && !new URLSearchParams(location.search).has('category') ? 'text-brand-200' : 'text-white'}`}
            >
              All Products
            </Link>
            {mainCategories.map((category) => {
              const isOpen = openCategory === category.id;
              const hasItems = category.items.length > 0;
              return (
                <div
                  key={category.id}
                  className="relative flex shrink-0 items-center"
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse' && hasItems) setOpenCategory(category.id);
                  }}
                  onPointerLeave={(event) => {
                    if (event.pointerType === 'mouse') setOpenCategory((current) => current === category.id ? null : current);
                  }}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setOpenCategory((current) => current === category.id ? null : current);
                  }}
                >
                  <div className={`flex h-9 shrink-0 items-center whitespace-nowrap rounded-md hover:bg-white/10 ${isOpen ? 'bg-white/10' : ''}`}>
                    <Link
                      to={category.to || shopCategoryLink(category.id)}
                      title={category.label}
                      onClick={() => setOpenCategory(null)}
                      className={`flex h-full shrink-0 items-center pl-1.5 xl:pl-2 text-[12px] font-semibold uppercase xl:text-[14px] xl:tracking-wide ${hasItems ? 'pr-0.5' : 'pr-1.5 xl:pr-2'}`}
                    >
                      <span className="max-w-[155px] truncate xl:max-w-[185px]">{category.label}</span>
                    </Link>
                    {hasItems && (
                      <button
                        type="button"
                        onClick={() => setOpenCategory(isOpen ? null : category.id)}
                        aria-label={`Show ${category.label} products`}
                        aria-expanded={isOpen}
                        className="flex h-full shrink-0 items-center pl-0.5 pr-2"
                      >
                        <ChevronDown className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {hasItems && isOpen && (
                    <div className="absolute left-1/2 top-full z-50 w-max min-w-[220px] max-w-72 -translate-x-1/2 rounded-b-lg border border-gray-200 bg-white py-2 text-[#2f455d] shadow-xl">
                      {category.items.map((item) => (
                        <Link
                          key={item.to || item.search || item.label}
                          to={item.to || shopCategoryLink(category.id, item.search, item.upcoming)}
                          onClick={() => setOpenCategory(null)}
                          className="block px-4 py-2.5 text-sm hover:bg-[#eaf0f6] focus:bg-[#eaf0f6]"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {moreCategories.length > 0 && (
              <div
                className="relative flex shrink-0 items-center"
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') setOpenCategory('more');
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType === 'mouse') setOpenCategory((current) => current === 'more' ? null : current);
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setOpenCategory((current) => current === 'more' ? null : current);
                }}
              >
                <button type="button" onClick={() => setOpenCategory(openCategory === 'more' ? null : 'more')} aria-expanded={openCategory === 'more'} className="flex h-9 items-center gap-1 rounded-md px-1.5 xl:px-2 text-[12px] font-semibold uppercase hover:bg-white/10 xl:text-[14px] xl:tracking-wide">
                  More <ChevronDown className="h-3 w-3" aria-hidden="true" />
                </button>
                {openCategory === 'more' && (
                  <div className="absolute right-0 top-full z-50 max-h-80 min-w-[200px] overflow-y-auto rounded-b-lg border border-gray-200 bg-white py-2 text-[#2f455d] shadow-xl">
                    {moreCategories.map((category) => (
                      <Link key={category.id} to={shopCategoryLink(category.id)} onClick={() => setOpenCategory(null)} className="block px-4 py-2.5 text-sm hover:bg-[#eaf0f6] focus:bg-[#eaf0f6]">
                        {category.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Account and cart */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-3">
            
            {/* User Profile / Login */}
            {isAuthenticated ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  aria-label="Account menu"
                  aria-expanded={userDropdownOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-1 px-1.5 py-1.5 text-xs font-medium text-white/90 hover:text-white transition-colors sm:gap-1.5 sm:px-2"
                >
                  <div className="flex h-7 min-w-7 sm:h-8 sm:min-w-8 items-center justify-center rounded-full border border-white/20 bg-[#385775] px-1 text-[10.5px] sm:text-[11px] font-bold text-white">
                    {initials}
                  </div>
                  <ChevronDown className={`w-3.5 h-3.5 text-brand-300 transition-transform duration-200 ${userDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-[#385775] bg-white text-[#172536] shadow-2xl">
                    <div className="bg-[#2a435d] px-4 py-4 text-white">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 min-w-9 items-center justify-center rounded-full bg-white px-1 text-xs font-bold text-[#385775]">{initials}</span>
                        <p className="text-sm font-bold">Your account</p>
                      </div>
                      <p className="mt-2 text-xs font-medium text-brand-200">+91 {user.mobileNumber}</p>
                      {user.city && user.pincode && <div className="mt-1 flex items-start gap-1 text-[11px] text-white/75">
                        <MapPinColorIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{user.city}, {user.pincode}</span>
                      </div>}
                    </div>
                    <Link to="/account" onClick={() => setUserDropdownOpen(false)} className="flex items-center gap-2 px-4 py-3 text-xs font-semibold text-[#2a435d] transition-colors duration-150 hover:bg-[#eaf0f6]">
                      <User className="h-4 w-4 text-[#385775]" />
                      <span>My Profile & Orders</span>
                    </Link>
                    <Link to="/cart" onClick={() => setUserDropdownOpen(false)} className="flex items-center gap-2 px-4 py-3 text-xs font-semibold text-[#2a435d] transition-colors duration-150 hover:bg-[#eaf0f6]">
                      <ShoppingCart className="h-4 w-4 text-[#385775]" />
                      <span>My Cart ({itemCount})</span>
                    </Link>
                    <button onClick={requestSignOut} className="flex w-full items-center gap-2 border-t border-[#e7eef5] px-4 py-3 text-left text-xs font-semibold text-[#2a435d] transition-colors duration-150 hover:bg-[#eaf0f6]">
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-[13px] font-medium text-white/95 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-brand-300 sm:text-[14px]"
              >
                <User className="h-4 w-4 shrink-0 text-white/85 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                <span>Account</span>
              </button>
            )}

            {/* Cart Button — Icon Only, Transparent BG */}
            <Link
              to="/cart"
              aria-label="View shopping cart"
              className="relative p-1.5 sm:p-2 text-white/90 hover:text-white transition-colors flex items-center justify-center group"
            >
              <ShoppingCart className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" />
              {itemCount > 0 && (
                <span className="absolute top-0 right-0 bg-[#ffd814] text-[#172536] font-extrabold text-[10px] w-4 h-4 rounded-full flex items-center justify-center border border-[#172536]">
                  {itemCount}
                </span>
              )}
            </Link>

          </div>
        </div>

        {/* Thin Horizontally Scrollable Mobile Product Categories Bar */}
        <nav
          aria-label="Mobile product categories"
          className="flex h-10 w-full items-center gap-1.5 overflow-x-auto overscroll-x-contain border-t border-white/10 bg-[#1d2e40] px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden"
        >
          {mobileCategoryLinks.map((item) => {
            const isActive = item.id === 'all'
              ? activeShopCategory === 'all'
              : activeShopCategory === item.id || (
                item.id === 'gps' && ['vehicle-gps', 'magnetic-trackers', 'fuel-sensors', 'personal-gps'].includes(activeShopCategory)
              );
            return (
              <Link
                key={item.id}
                to={item.to}
                className={`shrink-0 whitespace-nowrap rounded-sm px-3 py-1.5 text-[13px] font-bold tracking-wide transition-colors ${
                  isActive
                    ? 'bg-[#385775] text-white'
                    : 'text-white/95 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
    {showSignOutConfirm && createPortal(
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowSignOutConfirm(false); }}>
        <div ref={signOutDialogRef} role="dialog" aria-modal="true" aria-labelledby="sign-out-title" aria-describedby="sign-out-description" className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#c3d2e0] bg-white text-[#172536] shadow-2xl">
          <div className="bg-[#2a435d] px-6 py-5 text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-brand-200"><LogOut className="h-5 w-5" aria-hidden="true" /></span>
            <h2 id="sign-out-title" className="mt-3 text-xl font-bold">Sign out of your account?</h2>
          </div>
          <div className="px-6 py-5">
            <p id="sign-out-description" className="text-sm text-gray-600">You can sign in again at any time.</p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" autoFocus onClick={() => setShowSignOutConfirm(false)} className="rounded-lg border border-[#c3d2e0] px-4 py-2.5 text-sm font-bold text-[#2a435d] transition hover:bg-[#f5f8fb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#385775]">Cancel</button>
              <button type="button" onClick={confirmSignOut} className="rounded-lg bg-[#385775] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#2a435d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#385775]">Sign Out</button>
            </div>
          </div>
        </div>
      </div>,
      document.body
    )}
    </>
  );
};

export default Navbar;
