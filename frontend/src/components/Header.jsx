import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ChevronDown,
  Lock,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Shield,
  Tag,
  X,
} from 'lucide-react';
import { content } from '../content/site';
import { useLogoutMutation } from '../slices/usersApiSlice';
import { useGetProductsQuery } from '../slices/productsApiSlice';
import { logout } from '../slices/authSlice';
import { resetCart } from '../slices/cartSlice';
import { buildWhatsAppUrl, formatInrPrice } from '../utils/currency';

const Header = () => {
  const { cartItems } = useSelector((state) => state.cart);
  const { userInfo } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [logoutApiCall] = useLogoutMutation();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchRef = useRef(null);
  const megaRef = useRef(null);
  const userMenuRef = useRef(null);
  const adminMenuRef = useRef(null);

  // Preload suggestions cleanly when typing search query
  const { data: suggestionData } = useGetProductsQuery(
    { keyword: searchQuery.trim(), pageSize: 5 },
    { skip: searchQuery.trim().length < 2 }
  );

  const cartCount = cartItems.reduce((acc, item) => acc + item.qty, 0);
  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);

  const isMinimalHeader =
    location.pathname.startsWith('/shipping') ||
    location.pathname.startsWith('/payment') ||
    location.pathname.startsWith('/placeorder');

  useEffect(() => {
    setMegaOpen(false);
    setUserMenuOpen(false);
    setAdminMenuOpen(false);
    setMobileMenuOpen(false);
    setSearchFocused(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (megaRef.current && !megaRef.current.contains(e.target)) setMegaOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false);
      if (adminMenuRef.current && !adminMenuRef.current.contains(e.target)) setAdminMenuOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchFocused(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const logoutHandler = async () => {
    try {
      await logoutApiCall().unwrap();
      dispatch(logout());
      dispatch(resetCart());
      setUserMenuOpen(false);
      navigate('/login');
    } catch (err) {
      console.error(err);
    }
  };

  const submitSearch = (e) => {
    e.preventDefault();
    const cleaned = searchQuery.trim();
    setSearchFocused(false);
    if (cleaned) {
      navigate(`/search/${encodeURIComponent(cleaned)}`);
    } else {
      navigate('/products');
    }
  };

  const matchingCategories =
    searchQuery.trim().length >= 2
      ? content.categories
          .filter(
            (c) =>
              c.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
              c.description.toLowerCase().includes(searchQuery.trim().toLowerCase())
          )
          .slice(0, 4)
      : [];

  if (isMinimalHeader) {
    return (
      <header className="sticky top-0 z-40 border-b border-[#eae5d9] bg-[#f7f4ec]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#1e1b16]">
            <img
              src={content.brand.logoPath}
              alt={content.brand.logoAlt}
              className="h-9 w-9 rounded-lg object-contain bg-[#1e1b16] p-1"
            />
            <span className="font-serif text-xl">{content.brand.name}</span>
          </Link>

          <div className="flex items-center gap-4 text-xs font-semibold text-[#1e1b16]">
            <Link to="/cart" className="hover:text-[#a44a1d]">
              {content.nav.backToCartNavLabel}
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#343d32]/10 px-3 py-1 text-[#343d32]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{content.nav.secureCheckoutLabel}</span>
            </span>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#eae5d9] bg-[#f7f4ec]/95 backdrop-blur-md">
      {/* Top Announcement Strip */}
      <div className="bg-[#1e1b16] px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-[#eae5d9]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <span>{content.nav.announcementText}</span>
          <div className="hidden items-center gap-4 sm:flex">
            <a href={content.contact.phoneHref} className="hover:text-white">
              {content.nav.callCta}
            </a>
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">
              {content.nav.whatsappCta}
            </a>
          </div>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((p) => !p)}
            aria-label={mobileMenuOpen ? content.nav.menuCloseLabel : content.nav.menuOpenLabel}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#eae5d9] bg-white text-[#1e1b16] lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <Link to="/" className="flex items-center gap-2.5">
            <img
              src={content.brand.logoPath}
              alt={content.brand.logoAlt}
              className="h-10 w-10 rounded-xl bg-[#1e1b16] object-contain p-1.5 shadow-xs"
            />
            <div className="leading-tight">
              <span className="block font-serif text-lg font-semibold tracking-tight text-[#1e1b16] sm:text-xl">
                {content.brand.name}
              </span>
              <span className="hidden text-[10px] font-medium tracking-wide text-[#6b655b] sm:block">
                {content.nav.brandTagline}
              </span>
            </div>
          </Link>
        </div>

        {/* Search Bar */}
        <div ref={searchRef} className="relative hidden max-w-md flex-1 md:block lg:max-w-lg">
          <form onSubmit={submitSearch} className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6b655b]"
              aria-hidden="true"
            />
            <input
              type="text"
              name="q"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder={content.nav.searchPlaceholder}
              className="h-10 w-full rounded-full border border-[#e2dbcc] bg-white pl-10 pr-20 text-xs text-[#1e1b16] placeholder-[#8c8478] focus:border-[#a44a1d] focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-1.5 h-7 rounded-full bg-[#1e1b16] px-3.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#a44a1d]"
            >
              {content.nav.searchButtonLabel}
            </button>
          </form>

          {searchFocused && searchQuery.trim().length >= 2 ? (
            <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-[#eae5d9] bg-white shadow-[0_24px_56px_-12px_rgba(30,27,22,0.18)]">
              <div className="max-h-96 divide-y divide-[#f1ecdf] overflow-y-auto p-3">
                {matchingCategories.length > 0 ? (
                  <div className="pb-2">
                    <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#a44a1d]">
                      {content.nav.searchCategoriesHeading}
                    </p>
                    <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                      {matchingCategories.map((cat) => (
                        <Link
                          key={cat.slug}
                          to={`/products?category=${cat.slug}`}
                          onClick={() => setSearchFocused(false)}
                          className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-[#f7f4ec]"
                        >
                          <Tag className="h-3.5 w-3.5 text-[#a44a1d]" />
                          <span className="truncate text-xs font-semibold text-[#1e1b16]">{cat.name}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : null}

                {suggestionData?.products?.length > 0 ? (
                  <div className="pt-2">
                    <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#6b655b]">
                      {content.nav.searchProductsHeading}
                    </p>
                    {suggestionData.products.map((p) => (
                      <Link
                        key={p._id}
                        to={`/product/${p._id}`}
                        onClick={() => setSearchFocused(false)}
                        className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-[#f7f4ec]"
                      >
                        <img
                          src={p.image}
                          alt={p.name}
                          className="h-9 w-9 shrink-0 rounded-lg border border-[#eae5d9] bg-[#f7f4ec] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[#1e1b16]">{p.name}</p>
                          <p className="text-[11px] text-[#6b655b]">
                            {p.category} · {formatInrPrice(p.price)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : matchingCategories.length === 0 ? (
                  <p className="px-2 py-2 text-xs text-[#6b655b]">
                    {content.nav.searchNoMatchesLabel}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {/* Account, Admin & Cart Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {userInfo ? (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                id="username"
                onClick={() => setUserMenuOpen((p) => !p)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#e2dbcc] bg-white px-3.5 text-xs font-semibold text-[#1e1b16] transition-colors hover:border-[#1e1b16]"
              >
                <span className="max-w-[110px] truncate">{userInfo.name}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#6b655b]" />
              </button>

              {userMenuOpen ? (
                <div className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-2xl border border-[#eae5d9] bg-white p-1.5 shadow-lg">
                  <Link
                    to="/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#1e1b16] hover:bg-[#f7f4ec]"
                  >
                    <Package className="h-3.5 w-3.5 text-[#a44a1d]" />
                    <span>Profile &amp; Orders</span>
                  </Link>
                  <button
                    type="button"
                    onClick={logoutHandler}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#1e1b16] hover:bg-[#f7f4ec]"
                  >
                    <LogOut className="h-3.5 w-3.5 text-[#6b655b]" />
                    <span>Logout</span>
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="inline-flex h-9 items-center rounded-full border border-[#e2dbcc] bg-white px-3.5 text-xs font-semibold text-[#1e1b16] transition-colors hover:border-[#1e1b16]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="hidden h-9 items-center rounded-full bg-[#a44a1d] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#8b3c15] sm:inline-flex"
              >
                Create account
              </Link>
            </div>
          )}

          {userInfo && userInfo.isAdmin ? (
            <div ref={adminMenuRef} className="relative">
              <button
                type="button"
                id="adminmenu"
                onClick={() => setAdminMenuOpen((p) => !p)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#a44a1d]/30 bg-[#a44a1d]/10 px-3 text-xs font-semibold text-[#a44a1d] transition-colors hover:bg-[#a44a1d] hover:text-white"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Admin</span>
                <ChevronDown className="h-3 w-3" />
              </button>

              {adminMenuOpen ? (
                <div className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-2xl border border-[#eae5d9] bg-white p-1.5 shadow-lg">
                  <Link
                    to="/admin/productlist"
                    onClick={() => setAdminMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-xs font-semibold text-[#1e1b16] hover:bg-[#f7f4ec]"
                  >
                    Products
                  </Link>
                  <Link
                    to="/admin/orderlist"
                    onClick={() => setAdminMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-xs font-semibold text-[#1e1b16] hover:bg-[#f7f4ec]"
                  >
                    Orders
                  </Link>
                  <Link
                    to="/admin/userlist"
                    onClick={() => setAdminMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-xs font-semibold text-[#1e1b16] hover:bg-[#f7f4ec]"
                  >
                    Users
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}

          <Link
            to="/cart"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1e1b16] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#343d32]"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cart</span>
            {cartCount > 0 ? (
              <span className="ml-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#a44a1d] px-1.5 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            ) : null}
          </Link>
        </div>
      </div>

      {/* Desktop Department & Navigation Bar */}
      <div className="hidden border-t border-[#eae5d9]/80 bg-[#f7f4ec] lg:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-5 text-xs font-medium text-[#1e1b16]">
            {/* Mega-Menu Dropdown Trigger */}
            <div ref={megaRef} className="relative">
              <button
                type="button"
                onClick={() => setMegaOpen((p) => !p)}
                className="inline-flex items-center gap-1 font-semibold text-[#a44a1d] hover:text-[#1e1b16]"
              >
                <span>{content.nav.allDepartmentsLabel}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${megaOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {megaOpen ? (
                <div className="absolute left-0 top-full z-50 mt-2 w-[780px] rounded-2xl border border-[#eae5d9] bg-white p-6 shadow-[0_24px_60px_-16px_rgba(30,27,22,0.22)]">
                  <div className="grid grid-cols-3 gap-6">
                    {content.nav.megaMenuColumns.map((col) => (
                      <div key={col.title}>
                        <p className="border-b border-[#f1ecdf] pb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#a44a1d]">
                          {col.title}
                        </p>
                        <ul className="mt-2.5 space-y-1.5">
                          {col.items.map((item) => (
                            <li key={item.slug}>
                              <Link
                                to={`/products?category=${item.slug}`}
                                onClick={() => setMegaOpen(false)}
                                className="block text-xs text-[#1e1b16] hover:text-[#a44a1d]"
                              >
                                {item.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex items-center justify-between rounded-xl bg-[#efe9db] px-4 py-3">
                    <div>
                      <p className="text-xs font-bold text-[#1e1b16]">{content.nav.megaPromoTitle}</p>
                      <p className="text-[11px] text-[#6b655b]">{content.nav.megaPromoSubtitle}</p>
                    </div>
                    <Link
                      to="/products"
                      onClick={() => setMegaOpen(false)}
                      className="rounded-full bg-[#1e1b16] px-4 py-2 text-xs font-semibold text-white hover:bg-[#a44a1d]"
                    >
                      {content.nav.megaPromoCta}
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>

            {content.nav.quickDepartments.slice(0, 7).map((dept) => (
              <Link
                key={dept.slug}
                to={`/products?category=${dept.slug}`}
                className="transition-colors hover:text-[#a44a1d]"
              >
                {dept.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-4 text-xs font-semibold text-[#6b655b]">
            <Link to="/products" className="text-[#1e1b16] hover:text-[#a44a1d]">
              Catalog
            </Link>
            <Link to="/offers" className="hover:text-[#a44a1d]">
              Offers
            </Link>
            <Link to="/gallery" className="hover:text-[#a44a1d]">
              Gallery
            </Link>
            <Link to="/help" className="hover:text-[#a44a1d]">
              FAQ
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="border-t border-[#eae5d9] bg-white px-4 py-4 lg:hidden">
          <form onSubmit={submitSearch} className="mb-4 flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={content.nav.searchPlaceholder}
              className="h-10 flex-1 rounded-full border border-[#e2dbcc] px-4 text-xs"
            />
            <button
              type="submit"
              className="rounded-full bg-[#1e1b16] px-4 text-xs font-semibold text-white"
            >
              {content.nav.searchButtonLabel}
            </button>
          </form>

          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#a44a1d]">
            {content.nav.mobileDepartmentsLabel}
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {content.nav.quickDepartments.slice(0, 8).map((dept) => (
              <Link
                key={dept.slug}
                to={`/products?category=${dept.slug}`}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg bg-[#f7f4ec] px-3 py-2 text-xs font-medium text-[#1e1b16]"
              >
                {dept.label}
              </Link>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-3 border-t border-[#f1ecdf] pt-3 text-xs font-semibold text-[#1e1b16]">
            <Link to="/products" onClick={() => setMobileMenuOpen(false)}>
              All Products
            </Link>
            <Link to="/offers" onClick={() => setMobileMenuOpen(false)}>
              Offers
            </Link>
            <Link to="/gallery" onClick={() => setMobileMenuOpen(false)}>
              Gallery
            </Link>
            <Link to="/help" onClick={() => setMobileMenuOpen(false)}>
              Help &amp; FAQ
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
};

export default Header;
