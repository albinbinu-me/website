'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Heart,
  Lock,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Tag,
  X,
} from 'lucide-react';
import { useCustomerAuth } from '@/components/auth/CustomerAuthProvider';
import { useCart } from '@/components/products/CartProvider';
import { useShortlist } from '@/components/products/ShortlistProvider';
import { content } from '@/content/site';
import { querySearchIndex } from '@/lib/search-index';
import { trackCustomerEvent } from '@/lib/track-activity';
import { formatInrPrice } from '@/lib/whatsapp';

interface SearchSuggestionsPanelProps {
  query: string;
  onSelect: () => void;
}

function SearchSuggestionsPanel({ query, onSelect }: SearchSuggestionsPanelProps) {
  const results = useMemo(
    () => querySearchIndex(query, { categoryLimit: 4, productLimit: 5 }),
    [query],
  );
  const trimmed = query.trim();
  const hasAny = results.categories.length > 0 || results.products.length > 0;
  const viewAllText = `${content.nav.searchViewAllPrefix} "${trimmed}"`;

  return (
    <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-[#eae5d9] bg-white shadow-[0_24px_56px_-12px_rgba(30,27,22,0.18)]">
      {!hasAny ? (
        <div className="px-4 py-4 text-xs text-[#6b655b]">{content.nav.searchNoMatchesLabel}</div>
      ) : (
        <div className="max-h-[420px] divide-y divide-[#f1ecdf] overflow-y-auto">
          {results.categories.length > 0 ? (
            <div className="p-3">
              <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-[#a44a1d]">
                {content.nav.searchCategoriesHeading}
              </p>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {results.categories.map((cat) => {
                  const subLabel = cat.matchedHint ?? cat.description;
                  return (
                    <Link
                      key={cat.slug}
                      href={`/products?category=${cat.slug}`}
                      onClick={onSelect}
                      className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-[#f7f4ec]"
                    >
                      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-[#eae5d9] bg-[#f7f4ec]">
                        <Image
                          src={cat.image}
                          alt={cat.name}
                          fill
                          sizes="36px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#1e1b16]">{cat.name}</p>
                        <p className="truncate text-[11px] text-[#6b655b]">{subLabel}</p>
                      </div>
                      <Tag className="h-3.5 w-3.5 shrink-0 text-[#a44a1d]" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}

          {results.products.length > 0 ? (
            <div className="p-3">
              <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-[#6b655b]">
                {content.nav.searchProductsHeading}
              </p>
              <div className="space-y-1">
                {results.products.map((item) => {
                  const metaLabel = item.subCategory
                    ? `${item.categoryName} · ${item.subCategory}`
                    : item.categoryName;
                  return (
                    <Link
                      key={item.id}
                      href={`/products/${item.slug}`}
                      onClick={onSelect}
                      className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-[#f7f4ec]"
                    >
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[#eae5d9] bg-[#f7f4ec]">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#1e1b16]">{item.name}</p>
                        <p className="truncate text-[11px] text-[#6b655b]">{metaLabel}</p>
                      </div>
                      {typeof item.price === 'number' ? (
                        <span className="shrink-0 text-xs font-bold text-[#1e1b16]">
                          {formatInrPrice(item.price)}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      )}

      <Link
        href={`/products?q=${encodeURIComponent(trimmed)}`}
        onClick={() => {
          if (trimmed) {
            trackCustomerEvent({ eventType: 'search', searchQuery: trimmed });
          }
          onSelect();
        }}
        className="flex items-center justify-between border-t border-[#eae5d9] bg-[#f7f4ec] px-4 py-2.5 text-xs font-semibold text-[#1e1b16] transition-colors hover:bg-[#efe9db] hover:text-[#a44a1d]"
      >
        <span className="truncate">{viewAllText}</span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </Link>
    </div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { customer, openAuthModal, logout } = useCustomerAuth();
  const { itemCount: cartCount } = useCart();
  const { items: shortlistItems, openDrawer: openShortlistDrawer } = useShortlist();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const searchBarRef = useRef<HTMLFormElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setMegaMenuOpen(false);
        setAccountMenuOpen(false);
        setSearchOpen(false);
      }
    }
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (searchBarRef.current && !searchBarRef.current.contains(target)) {
        setSearchOpen(false);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(target)) {
        setAccountMenuOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, []);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    setMegaMenuOpen(false);
    setSearchOpen(false);
    if (trimmed) {
      trackCustomerEvent({ eventType: 'search', searchQuery: trimmed });
      router.push(`/products?q=${encodeURIComponent(trimmed)}`);
      return;
    }
    router.push('/products');
  }

  function toggleSearchOverlay() {
    setSearchOpen((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => searchInputRef.current?.focus(), 20);
      }
      return next;
    });
  }

  const isAuthRoute = pathname === '/login' || pathname === '/signup';
  const isCheckoutRoute = pathname === '/checkout';

  const brandEmblem = (
    <Link href="/" className="group inline-flex shrink-0 items-center gap-3 focus:outline-none">
      <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-[#1e1b16] p-1 shadow-xs transition-transform duration-200 group-hover:scale-105">
        <Image
          src={content.brand.logoPath}
          alt={content.brand.logoAlt}
          width={36}
          height={36}
          className="h-full w-full object-contain"
          unoptimized
          priority
        />
      </span>
    </Link>
  );

  if (isAuthRoute) {
    return (
      <header className="w-full border-b border-[#eae5d9] bg-[#f7f4ec]">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {brandEmblem}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#a44a1d] transition-colors hover:text-[#1e1b16]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{content.nav.backToShopLabel.replace('← ', '')}</span>
          </Link>
        </div>
      </header>
    );
  }

  if (isCheckoutRoute) {
    return (
      <header className="w-full border-b border-[#eae5d9] bg-[#f7f4ec]">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {brandEmblem}
          <div className="flex items-center gap-5 text-xs font-medium">
            <Link
              href="/cart"
              className="inline-flex items-center gap-1.5 font-semibold text-[#a44a1d] hover:text-[#1e1b16]"
            >
              <span>{content.nav.backToCartNavLabel}</span>
            </Link>
            <span className="inline-flex items-center gap-1.5 text-[#6b655b]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{content.nav.secureCheckoutLabel}</span>
            </span>
          </div>
        </div>
      </header>
    );
  }

  const cartLabelWithCount = `${content.nav.cartLabel} (${cartCount})`;
  const customerFirstName = customer?.name?.trim().split(/\s+/)[0] || '';
  const customerInitial = customerFirstName.charAt(0).toUpperCase() || 'M';
  const showDropdown = searchOpen && searchQuery.trim().length > 0;

  return (
    <>
      {/* Top Dark Espresso Announcement Strip */}
      <div className="bg-[#1e1b16] px-4 py-2 text-center text-[11px] font-medium tracking-wide text-[#eae5d9]">
        <p className="mx-auto max-w-7xl truncate">{content.nav.announcementText}</p>
      </div>

      {/* Main Sticky Warm Editorial Header */}
      <header
        onMouseLeave={() => setMegaMenuOpen(false)}
        className="sticky top-0 z-40 w-full border-b border-[#eae5d9] bg-[#f7f4ec]/95 backdrop-blur-md"
      >
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            {brandEmblem}

            {/* Clean Editorial Navigation Row */}
            <nav
              aria-label={content.footer.quickLinksHeading}
              className="hidden items-center gap-6 lg:flex"
            >
              {content.nav.links.map((item) => {
                const isShopLink = item.href === '/products';
                const isActive =
                  item.href === '/'
                    ? pathname === '/'
                    : item.href.startsWith('/#')
                      ? false
                      : pathname.startsWith(item.href.split('#')[0] ?? item.href);

                if (isShopLink) {
                  return (
                    <div
                      key={item.href}
                      className="relative"
                      onMouseEnter={() => setMegaMenuOpen(true)}
                    >
                      <Link
                        href={item.href}
                        className={`inline-flex items-center gap-1 text-[13px] font-medium transition-colors ${
                          isActive || megaMenuOpen
                            ? 'font-semibold text-[#a44a1d]'
                            : 'text-[#1e1b16]/85 hover:text-[#a44a1d]'
                        }`}
                      >
                        <span>{item.label}</span>
                        <ChevronDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                      </Link>
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'font-semibold text-[#a44a1d]'
                        : 'text-[#1e1b16]/85 hover:text-[#a44a1d]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Minimal Actions */}
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={toggleSearchOverlay}
              aria-expanded={searchOpen}
              aria-label={content.nav.searchButtonLabel}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1e1b16]/80 transition-colors hover:bg-[#efe9db] hover:text-[#1e1b16]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={openShortlistDrawer}
              aria-label={content.nav.shortlistLabel}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1e1b16]/80 transition-colors hover:bg-[#efe9db] hover:text-[#1e1b16]"
            >
              <Heart
                className={
                  shortlistItems.length > 0 ? 'h-4 w-4 fill-[#a44a1d] text-[#a44a1d]' : 'h-4 w-4'
                }
                aria-hidden="true"
              />
              {shortlistItems.length > 0 ? (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#a44a1d]" />
              ) : null}
            </button>

            <Link
              href="/cart"
              aria-label={cartLabelWithCount}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-[#1e1b16] transition-colors hover:bg-[#efe9db]"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{cartLabelWithCount}</span>
              <span className="sm:hidden">{cartCount}</span>
            </Link>

            {customer ? (
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-expanded={accountMenuOpen}
                  aria-label={content.nav.accountLabel}
                  className="inline-flex h-9 items-center gap-2 rounded-full bg-[#1e1b16] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#343d32]"
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#a44a1d] text-[10px] font-bold text-white">
                    {customerInitial}
                  </span>
                  <span className="hidden max-w-20 truncate sm:inline">{customerFirstName}</span>
                </button>

                {accountMenuOpen ? (
                  <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-[#eae5d9] bg-white p-2 shadow-[0_20px_50px_-12px_rgba(30,27,22,0.2)]">
                    <div className="border-b border-[#f1ecdf] px-3 py-2.5">
                      <p className="truncate text-xs font-semibold text-[#1e1b16]">
                        {customer.name}
                      </p>
                      <p className="truncate text-[11px] text-[#6b655b]">
                        {customer.phone || customer.email}
                      </p>
                    </div>
                    <div className="py-1">
                      <Link
                        href="/account"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#1e1b16] transition-colors hover:bg-[#f7f4ec]"
                      >
                        <Package className="h-3.5 w-3.5 text-[#a44a1d]" aria-hidden="true" />
                        <span>{content.nav.accountLabel}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          void logout();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#a44a1d] transition-colors hover:bg-[#f7f4ec]"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{content.accountPage.signOutCta}</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="inline-flex h-9 items-center justify-center rounded-full bg-[#1e1b16] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#343d32]"
              >
                <span>{content.nav.signInLabel}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? content.nav.menuCloseLabel : content.nav.menuOpenLabel}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#eae5d9] bg-white text-[#1e1b16] lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Expandable Minimal Search Overlay Bar */}
        {searchOpen ? (
          <div className="border-t border-[#eae5d9] bg-[#f7f4ec] px-4 py-3 sm:px-6 lg:px-8">
            <form
              ref={searchBarRef}
              onSubmit={handleSearchSubmit}
              className="relative mx-auto max-w-3xl"
            >
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b655b]"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={content.nav.searchPlaceholder}
                aria-label={content.nav.searchButtonLabel}
                className="h-11 w-full rounded-full border border-[#d9d2c2] bg-white pl-11 pr-24 text-sm text-[#1e1b16] placeholder:text-[#6b655b] focus:border-[#a44a1d] focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-[#1e1b16] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#a44a1d]"
              >
                {content.nav.searchButtonLabel}
              </button>

              {showDropdown ? (
                <SearchSuggestionsPanel
                  query={searchQuery}
                  onSelect={() => {
                    setSearchOpen(false);
                    setMegaMenuOpen(false);
                  }}
                />
              ) : null}
            </form>
          </div>
        ) : null}

        {/* Editorial 35-Department Hover Mega Menu */}
        {megaMenuOpen ? (
          <div className="hidden border-t border-[#eae5d9] bg-white shadow-[0_24px_60px_-15px_rgba(30,27,22,0.16)] lg:block">
            <div className="mx-auto grid max-w-7xl grid-cols-12 gap-8 px-8 py-7">
              <div className="col-span-8 grid grid-cols-3 gap-6">
                {content.nav.megaMenuColumns.map((column) => (
                  <div key={column.title}>
                    <p className="border-b border-[#f1ecdf] pb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#a44a1d]">
                      {column.title}
                    </p>
                    <ul className="mt-3 space-y-2">
                      {column.items.map((item) => (
                        <li key={item.slug}>
                          <Link
                            href={`/products?category=${item.slug}`}
                            onClick={() => setMegaMenuOpen(false)}
                            className="block text-[13px] font-medium text-[#1e1b16]/80 transition-colors hover:text-[#a44a1d]"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="col-span-4">
                <Link
                  href="/products"
                  onClick={() => setMegaMenuOpen(false)}
                  className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#eae5d9] bg-[#f7f4ec] transition-all hover:border-[#a44a1d]/50"
                >
                  <div className="relative h-36 w-full overflow-hidden bg-[#efe9db]">
                    <Image
                      src={content.home.showroomInteriorImage}
                      alt={content.home.showroomInteriorAlt}
                      fill
                      sizes="360px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <p className="font-serif text-lg font-medium text-[#1e1b16]">
                      {content.nav.megaPromoTitle}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#6b655b]">
                      {content.nav.megaPromoSubtitle}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#a44a1d]">
                      <span>{content.nav.shopDropdownAllLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        ) : null}

        {/* Mobile Menu Drawer */}
        {mobileOpen ? (
          <div className="max-h-[calc(100vh-105px)] overflow-y-auto border-t border-[#eae5d9] bg-[#f7f4ec] px-4 py-5 shadow-lg lg:hidden">
            <nav aria-label={content.footer.quickLinksHeading} className="flex flex-col space-y-1">
              {content.nav.links.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2 text-sm font-medium text-[#1e1b16] hover:bg-[#efe9db]"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-[#1e1b16] hover:bg-[#efe9db]"
              >
                {content.nav.storeLocatorLabel}
              </Link>
            </nav>

            <div className="mt-4 border-t border-[#eae5d9] pt-4">
              <p className="px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#a44a1d]">
                {content.nav.mobileDepartmentsLabel}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {content.categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/products?category=${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="truncate rounded-xl px-3 py-1.5 text-xs font-medium text-[#6b655b] hover:bg-[#efe9db] hover:text-[#1e1b16]"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </header>
    </>
  );
}
