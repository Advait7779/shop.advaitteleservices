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
  ShoppingCart, User, LogOut, Menu, X, ChevronDown, ChevronRight, ArrowRight, MapPin
} from 'lucide-react';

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
  const { itemCount, showToast } = useCart();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(null);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [openCategory, setOpenCategory] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const signOutDialogRef = useRef(null);
  const initials = accountInitials(user?.fullName);

  const requestSignOut = () => {
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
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
    setMobileMenuOpen(false);
    setMobileExpanded(null);
    setUserDropdownOpen(false);
    setOpenCategory(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    const onEscape = (event) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        setUserDropdownOpen(false);
        setOpenCategory(null);
        setShowSignOutConfirm(false);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('keydown', onEscape);
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('keydown', onEscape);
    };
  }, []);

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
    <header className={`fixed inset-x-0 top-0 z-40 w-full text-white ${scrolled ? 'shadow-xl' : ''}`}>
      <div className="bg-[#293d54]">
        <div className="flex h-[58px] items-center justify-between gap-2 px-4 sm:px-6 lg:h-[62px] lg:gap-4 xl:px-9">
          {/* Brand at the left of the main header */}
          <Link to="/" className="group flex shrink-0 items-center gap-2 lg:gap-2.5">
            <img 
              src="/logo.png" 
              alt=""
              className="h-8 w-8 shrink-0 object-contain transition-transform duration-200 group-hover:scale-105 sm:h-9 sm:w-9"
            />
            <div>
              <span className="block whitespace-nowrap text-[clamp(10px,3.2vw,13px)] font-extrabold uppercase leading-tight tracking-tight text-white drop-shadow-sm sm:text-sm xl:text-base">Advait Teleservices</span>
              <span className="block text-[8px] font-bold uppercase tracking-[0.1em] text-brand-200 sm:text-[9px]">Pvt. Ltd.</span>
            </div>
          </Link>

          <nav aria-label="Product categories" className="hidden h-full min-w-0 flex-1 items-stretch justify-center gap-0.5 lg:flex xl:gap-2 2xl:gap-5">
            <Link
              to="/shop"
              className={`flex h-9 shrink-0 items-center self-center whitespace-nowrap rounded-md px-2 text-[11px] font-semibold uppercase hover:bg-white/10 xl:text-xs xl:tracking-wide ${location.pathname === '/shop' && !new URLSearchParams(location.search).has('category') ? 'text-brand-200' : 'text-white'}`}
            >
              All Products
            </Link>
            {mainCategories.map((category) => {
              const isOpen = openCategory === category.id;
              const hasItems = category.items.length > 0;
              return (
                <div
                  key={category.id}
                  className="relative flex min-w-0 items-center"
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
                  <div className={`flex h-9 min-w-0 items-center whitespace-nowrap rounded-md hover:bg-white/10 ${isOpen ? 'bg-white/10' : ''}`}>
                    <Link
                      to={category.to || shopCategoryLink(category.id)}
                      title={category.label}
                      onClick={() => setOpenCategory(null)}
                      className={`flex h-full min-w-0 items-center pl-2 text-[11px] font-semibold uppercase xl:text-xs xl:tracking-wide ${hasItems ? 'pr-0.5' : 'pr-2'}`}
                    >
                      <span className="max-w-[148px] truncate xl:max-w-[175px]">{category.label}</span>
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
                <button type="button" onClick={() => setOpenCategory(openCategory === 'more' ? null : 'more')} aria-expanded={openCategory === 'more'} className="flex h-9 items-center gap-1 rounded-md px-2 text-[11px] font-semibold uppercase hover:bg-white/10 xl:text-xs xl:tracking-wide">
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
          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            
            {/* User Profile / Login */}
            {isAuthenticated ? (
              <div className="relative hidden lg:block">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  aria-label="Account menu"
                  aria-expanded={userDropdownOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-white/90 hover:text-white transition-colors"
                >
                  <div className="flex h-8 min-w-8 items-center justify-center rounded-full border border-white/20 bg-[#385775] px-1 text-[11px] font-bold text-white">
                    {initials}
                  </div>
                  <ChevronDown className={`w-3.5 h-3.5 text-brand-300 transition-transform duration-200 ${userDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-[#385775] bg-white text-[#172536] shadow-2xl">
                    <div className="bg-[#2a435d] px-4 py-4 text-white">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 min-w-9 items-center justify-center rounded-full bg-white px-1 text-xs font-bold text-[#385775]">{initials}</span>
                        <p className="text-sm font-bold">Your account</p>
                      </div>
                      <p className="mt-2 text-xs font-medium text-brand-200">+91 {user.mobileNumber}</p>
                      {user.city && user.pincode && <div className="mt-1 flex items-start gap-1 text-[11px] text-white/75">
                        <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-brand-300" />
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
              <div className="hidden items-center gap-1 whitespace-nowrap text-xs font-medium text-white/90 lg:flex sm:text-[13px]">
                <User className="h-3.5 w-3.5 text-white/80" aria-hidden="true" />
                <button type="button" onClick={() => openAuthModal()} className="rounded px-1 py-1.5 hover:text-white focus-visible:outline-2 focus-visible:outline-brand-300">Account</button>
              </div>
            )}

            {/* Cart Button — Icon Only, Transparent BG */}
            <Link
              to="/cart"
              aria-label="View shopping cart"
              className="relative p-2 text-white/90 hover:text-white transition-colors flex items-center justify-center group"
            >
              <ShoppingCart className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" />
              {itemCount > 0 && (
                <span className="absolute top-0 right-0 bg-brand-500 text-white font-bold text-[10px] w-4 h-4 rounded-full flex items-center justify-center border border-[#172536]">
                  {itemCount}
                </span>
              )}
            </Link>

            {/* Mobile Menu Toggle */}
            <button type="button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="lg:hidden p-2 text-white hover:text-brand-400 rounded-lg transition-colors duration-150" aria-label="Toggle menu" aria-expanded={mobileMenuOpen} aria-controls="mobile-storefront-menu">
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>
    </header>
    {typeof document !== 'undefined' && createPortal(
      <div
        id="mobile-storefront-menu"
        inert={!mobileMenuOpen}
        aria-hidden={!mobileMenuOpen}
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-300 ${mobileMenuOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`}
      >
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="absolute inset-0 bg-[#0d1826]/55 backdrop-blur-[2px]"
          aria-hidden="true"
        />

        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          className={`relative ml-auto flex h-dvh w-[84%] max-w-[330px] flex-col bg-white text-[#172536] shadow-2xl transition-transform duration-300 ease-out ${mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}
        >
          {/* Drawer Brand Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[#e8eef4] px-5 py-4">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-w-0 items-center gap-2.5"
            >
              <img src="/logo.png" alt="" className="h-8 w-8 shrink-0 object-contain" />
              <div className="min-w-0">
                <span className="block truncate text-[13px] font-extrabold uppercase leading-tight tracking-tight text-[#172536]">
                  Advait Teleservices
                </span>
                <span className="block text-[9px] font-bold uppercase tracking-[0.12em] text-[#385775]">
                  Pvt. Ltd.
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#dde5ed] bg-white text-[#4b6075] transition-colors hover:bg-[#f4f7fa] hover:text-[#172536]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable Card Menu Items */}
          <nav aria-label="Mobile product categories" className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
            <Link
              to="/shop"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                location.pathname === '/shop' && !new URLSearchParams(location.search).has('category')
                  ? 'border-[#b9cce0] bg-[#eef4fa] text-[#293d54]'
                  : 'border-[#e6edf4] bg-[#fafcfe] text-[#172536] hover:bg-[#f2f6fa]'
              }`}
            >
              <span>All Products</span>
              <ChevronRight className="h-4 w-4 text-[#7a8ea3]" aria-hidden="true" />
            </Link>

            {navMenus.map((menu) => {
              const hasItems = menu.items.length > 0;
              const isExpanded = mobileExpanded === menu.id;
              return (
                <div
                  key={menu.id}
                  className="overflow-hidden rounded-xl border border-[#e6edf4] bg-[#fafcfe]"
                >
                  <div className={`flex items-center justify-between transition-colors ${isExpanded ? 'bg-[#f1f6fb]' : 'hover:bg-[#f2f6fa]'}`}>
                    <Link
                      to={menu.to || shopCategoryLink(menu.id)}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 px-4 py-3 text-sm font-semibold text-[#172536]"
                    >
                      {menu.label}
                    </Link>
                    {hasItems ? (
                      <button
                        type="button"
                        onClick={() => setMobileExpanded(isExpanded ? null : menu.id)}
                        aria-label={`Toggle ${menu.label} submenu`}
                        aria-expanded={isExpanded}
                        className="px-4 py-3 text-[#5b7186] hover:text-[#172536]"
                      >
                        <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? 'rotate-180 text-[#293d54]' : ''}`} aria-hidden="true" />
                      </button>
                    ) : (
                      <Link
                        to={menu.to || shopCategoryLink(menu.id)}
                        onClick={() => setMobileMenuOpen(false)}
                        aria-label={menu.label}
                        className="px-4 py-3 text-[#7a8ea3]"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    )}
                  </div>

                  {hasItems && isExpanded && (
                    <div className="space-y-0.5 border-t border-[#e6edf4] bg-white px-2.5 py-2">
                      {menu.items.map((item) => (
                        <Link
                          key={item.to || item.search || item.label}
                          to={item.to || shopCategoryLink(menu.id, item.search, item.upcoming)}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium text-[#364d63] transition-colors hover:bg-[#eef4fa] hover:text-[#172536]"
                        >
                          <span>{item.label}</span>
                          <ChevronRight className="h-3.5 w-3.5 text-[#8ea0b2]" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Pinned Bottom Action Pills */}
          <div className="space-y-2.5 border-t border-[#e8eef4] bg-white px-4 py-4">
            <Link
              to="/cart"
              onClick={() => setMobileMenuOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#293d54] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#172536]"
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              <span>My Cart{itemCount > 0 ? ` (${itemCount})` : ''}</span>
            </Link>

            {isAuthenticated ? (
              <div className="space-y-2">
                <Link
                  to="/account"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-[#293d54] bg-white px-5 py-2.5 text-sm font-bold text-[#172536] transition-colors hover:bg-[#f2f6fa]"
                >
                  <User className="h-4 w-4 text-[#293d54]" aria-hidden="true" />
                  <span>My Profile ({initials})</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={requestSignOut}
                  className="flex w-full items-center justify-center gap-1.5 py-1 text-xs font-semibold text-[#5c7185] hover:text-[#172536]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => { setMobileMenuOpen(false); openAuthModal(); }}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-[#293d54] bg-white px-5 py-2.5 text-sm font-bold text-[#172536] transition-colors hover:bg-[#f2f6fa]"
              >
                <User className="h-4 w-4 text-[#293d54]" aria-hidden="true" />
                <span>Account / Sign In</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </aside>
      </div>,
      document.body
    )}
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
