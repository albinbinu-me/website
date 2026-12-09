'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Heart,
  LayoutGrid,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Package,
  Phone,
  Search,
  ShoppingBag,
  Tag,
  User,
  X,
} from 'lucide-react';
import { useCustomerAuth } from '@/components/auth/CustomerAuthProvider';
import { useCart } from '@/components/products/CartProvider';
import { useShortlist } from '@/components/products/ShortlistProvider';
import { content } from '@/content/site';
import { querySearchIndex } from '@/lib/search-index';
import { buildWhatsAppUrl, formatInrPrice } from '@/lib/whatsapp';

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
    <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-[#e5e2dc] bg-white shadow-[0_22px_50px_-10px_rgba(0,0,0,0.22)]">
      {!hasAny ? (
        <div className="px-4 py-4 text-xs text-[#6e6e73]">{content.nav.searchNoMatchesLabel}</div>
      ) : (
        <div className="max-h-[420px] divide-y divide-[#f1efe9] overflow-y-auto">
          {results.categories.length > 0 ? (
            <div className="p-3">
              <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-[#8a6d14]">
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
                      className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-[#faf6ee]"
                    >
                      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md border border-[#eceae4] bg-[#f8f7f4]">
                        <Image
                          src={cat.image}
                          alt={cat.name}
                          fill
                          sizes="36px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#1d1d1f]">{cat.name}</p>
                        <p className="truncate text-[11px] text-[#6e6e73]">{subLabel}</p>
                      </div>
                      <Tag className="h-3.5 w-3.5 shrink-0 text-[#9a7b16]" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}

          {results.products.length > 0 ? (
            <div className="p-3">
              <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-[#6e6e73]">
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
                      className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-[#f8f7f4]"
                    >
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border border-[#eceae4] bg-[#f8f7f4]">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#1d1d1f]">{item.name}</p>
                        <p className="truncate text-[11px] text-[#6e6e73]">{metaLabel}</p>
                      </div>
                      {typeof item.price === 'number' ? (
                        <span className="shrink-0 text-xs font-bold text-[#1d1d1f]">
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
        onClick={onSelect}
        className="flex items-center justify-between border-t border-[#eceae4] bg-[#faf9f6] px-4 py-2.5 text-xs font-semibold text-[#1d1d1f] transition-colors hover:bg-[#f3efe5] hover:text-[#9a7b16]"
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
  const { itemCount: cartCount, openDrawer: openCartDrawer } = useCart();
  const { items: shortlistItems, openDrawer } = useShortlist();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const desktopSearchRef = useRef<HTMLFormElement>(null);
  const mobileSearchRef = useRef<HTMLFormElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setMegaMenuOpen(false);
        setAccountMenuOpen(false);
        setSearchFocused(false);
      }
    }
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      const inDesktop = desktopSearchRef.current?.contains(target);
      const inMobile = mobileSearchRef.current?.contains(target);
      const inAccount = accountMenuRef.current?.contains(target);
      if (!inDesktop && !inMobile) {
        setSearchFocused(false);
      }
      if (!inAccount) {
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

  const customerInitial = customer?.name?.trim().charAt(0).toUpperCase() || 'M';

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    setMegaMenuOpen(false);
    setSearchFocused(false);
    if (trimmed) {
      router.push(`/products?q=${encodeURIComponent(trimmed)}`);
      return;
    }
    router.push('/products');
  }

  function handleSuggestionSelected() {
    setSearchFocused(false);
    setMobileOpen(false);
    setMegaMenuOpen(false);
  }

  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);
  const showDropdown = searchFocused && searchQuery.trim().length > 0;

  return (
    <>
      {/* Tier 1: Obsidian Showroom Utility Bar */}
      <div className="border-b border-[#27272a] bg-[#18181b] text-[11px] text-white/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/contact"
              className="inline-flex min-w-0 items-center gap-1.5 font-medium text-white transition-colors hover:text-[#f5c518]"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#f5c518]" aria-hidden="true" />
              <span className="truncate">{content.contact.addressLine1}</span>
            </Link>
            <span aria-hidden="true" className="hidden h-3 w-px bg-white/20 md:inline-block" />
            <span className="hidden items-center gap-1.5 text-white/75 md:inline-flex">
              <Clock className="h-3 w-3 shrink-0 text-[#f5c518]" aria-hidden="true" />
              <span>{content.nav.hoursCompact}</span>
            </span>
          </div>

          <div className="hidden shrink-0 items-center gap-4 sm:flex">
            <a
              href={content.contact.phoneHref}
              className="inline-flex items-center gap-1.5 font-medium text-white/90 transition-colors hover:text-[#f5c518]"
            >
              <Phone className="h-3 w-3 text-[#f5c518]" aria-hidden="true" />
              <span>{content.contact.phoneDisplay}</span>
            </a>
            <span aria-hidden="true" className="h-3 w-px bg-white/20" />
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#f5c518] transition-colors hover:text-white"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{content.nav.whatsappCta}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Tier 2 + Tier 3: Sticky Storefront Header */}
      <header
        onMouseLeave={() => setMegaMenuOpen(false)}
        className="sticky top-0 z-40 w-full border-b border-[#e6e3dc] bg-white/95 shadow-[0_2px_12px_rgba(0,0,0,0.04)] backdrop-blur-md"
      >
        {/* Tier 2: Larger Brand Lockup + Indexed Live Search + Utility Actions */}
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
          <Link href="/" className="group flex shrink-0 items-center gap-3.5 focus:outline-none">
            <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-[#18181b] p-1.5 shadow-sm ring-1 ring-black/10 transition-transform duration-200 group-hover:scale-105">
              <Image
                src={content.brand.logoPath}
                alt={content.brand.logoAlt}
                width={46}
                height={46}
                className="h-full w-full object-contain"
                unoptimized
                priority
              />
            </span>
            <span className="flex flex-col">
              <span className="text-lg font-bold tracking-tight text-[#1d1d1f] sm:text-xl">
                {content.brand.name}
              </span>
              <span className="hidden text-[11px] font-medium text-[#6e6e73] sm:block">
                {content.nav.brandTagline}
              </span>
            </span>
          </Link>

          {/* Desktop/Tablet Wide Centered Search Bar with Live Autocomplete */}
          <form
            ref={desktopSearchRef}
            onSubmit={handleSearchSubmit}
            className="relative hidden max-w-xl flex-1 md:block"
          >
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setSearchFocused(true);
              }}
              placeholder={content.nav.searchPlaceholder}
              aria-label={content.nav.searchButtonLabel}
              className="h-11 w-full rounded-xl border border-[#d6d3cb] bg-[#f8f7f4] pl-4 pr-11 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] transition-all focus:border-[#1d1d1f] focus:bg-white focus:shadow-sm focus:outline-none"
            />
            <button
              type="submit"
              aria-label={content.nav.searchButtonLabel}
              className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#52525b] transition-colors hover:bg-[#ece9e1] hover:text-[#1d1d1f]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            {showDropdown ? (
              <SearchSuggestionsPanel query={searchQuery} onSelect={handleSuggestionSelected} />
            ) : null}
          </form>

          {/* Right Utility Actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/contact"
              className="hidden h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#1d1d1f] transition-colors hover:bg-[#f6f4ef] xl:inline-flex"
            >
              <MapPin className="h-4 w-4 text-[#9a7b16]" aria-hidden="true" />
              <span>{content.nav.storeLocatorLabel}</span>
            </Link>

            {customer ? (
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-expanded={accountMenuOpen}
                  aria-label={content.nav.accountLabel}
                  title={customer.name}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#18181b] text-xs font-bold text-[#f5c518] shadow-xs ring-1 ring-[#d4a812]/40 transition-all hover:-translate-y-0.5 hover:bg-[#27272a]"
                >
                  <span>{customerInitial}</span>
                </button>

                {accountMenuOpen ? (
                  <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-[#e6e3dc] bg-white p-2 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.22)]">
                    <div className="border-b border-[#f1efe9] px-3 py-2.5">
                      <p className="truncate text-xs font-semibold text-[#1d1d1f]">
                        {customer.name}
                      </p>
                      <p className="truncate text-[11px] text-[#6e6e73]">{customer.email}</p>
                    </div>
                    <div className="py-1">
                      <Link
                        href="/account"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#1d1d1f] transition-colors hover:bg-[#faf9f6]"
                      >
                        <Package className="h-3.5 w-3.5 text-[#9a7b16]" aria-hidden="true" />
                        <span>{content.nav.accountLabel}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          void logout();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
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
                aria-label={content.nav.signInLabel}
                title={content.nav.signInLabel}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#e6e3dc] bg-white text-[#1d1d1f] shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#1d1d1f]/30 hover:bg-[#faf9f6] hover:shadow-sm"
              >
                <User className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={openDrawer}
              aria-label={content.nav.shortlistLabel}
              className="relative inline-flex h-10 items-center gap-2 rounded-lg border border-[#e6e3dc] bg-white px-3 text-xs font-semibold text-[#1d1d1f] shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#1d1d1f]/30 hover:bg-[#faf9f6] hover:shadow-sm"
            >
              <Heart
                className={
                  shortlistItems.length > 0
                    ? 'h-4 w-4 fill-[#dc2626] text-[#dc2626]'
                    : 'h-4 w-4 text-[#1d1d1f]'
                }
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{content.nav.shortlistLabel}</span>
              {shortlistItems.length > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#18181b] px-1.5 text-[10px] font-bold text-[#f5c518]">
                  {shortlistItems.length}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={openCartDrawer}
              aria-label={content.nav.cartLabel}
              className="relative inline-flex h-10 items-center gap-2 rounded-lg border border-[#e6e3dc] bg-white px-3 text-xs font-semibold text-[#1d1d1f] shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#c9a227] hover:bg-[#faf6ee] hover:shadow-sm"
            >
              <ShoppingBag className="h-4 w-4 text-[#1d1d1f]" aria-hidden="true" />
              <span className="hidden sm:inline">{content.nav.cartLabel}</span>
              {cartCount > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f5c518] px-1.5 text-[10px] font-bold text-[#111113]">
                  {cartCount}
                </span>
              ) : null}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-10 items-center gap-1.5 rounded-lg bg-[#18181b] px-4 text-xs font-semibold text-white shadow-xs transition-all hover:-translate-y-0.5 hover:bg-[#15803d] hover:shadow-sm sm:inline-flex"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{content.nav.whatsappCta}</span>
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? content.nav.menuCloseLabel : content.nav.menuOpenLabel}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#e6e3dc] bg-[#faf9f6] text-[#1d1d1f] transition-colors hover:bg-[#ece9e1] lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Quick Search Bar with Live Autocomplete */}
        <div className="border-t border-[#f0eee8] bg-[#faf9f6] px-4 py-2 md:hidden">
          <form ref={mobileSearchRef} onSubmit={handleSearchSubmit} className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setSearchFocused(true);
              }}
              placeholder={content.nav.searchPlaceholder}
              aria-label={content.nav.searchButtonLabel}
              className="h-9 w-full rounded-lg border border-[#d6d3cb] bg-white pl-9 pr-3 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#1d1d1f] focus:outline-none"
            />
            {showDropdown ? (
              <SearchSuggestionsPanel query={searchQuery} onSelect={handleSuggestionSelected} />
            ) : null}
          </form>
        </div>

        {/* Tier 3: Architectural Department Strip & Distinct Store Page Nav */}
        <div className="relative hidden border-t border-[#ece9e1] bg-[#f7f5f0] lg:block">
          <div className="mx-auto flex h-12 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                aria-expanded={megaMenuOpen}
                onMouseEnter={() => setMegaMenuOpen(true)}
                onClick={() => setMegaMenuOpen((prev) => !prev)}
                className={`inline-flex h-8 shrink-0 items-center gap-2 rounded-full px-3.5 text-xs font-semibold shadow-xs transition-all ${
                  megaMenuOpen || pathname.startsWith('/products')
                    ? 'bg-[#f5c518] text-[#111113] ring-1 ring-[#d4a812]'
                    : 'bg-[#18181b] text-white hover:bg-[#27272a]'
                }`}
              >
                <LayoutGrid
                  className={`h-3.5 w-3.5 ${
                    megaMenuOpen || pathname.startsWith('/products')
                      ? 'text-[#111113]'
                      : 'text-[#f5c518]'
                  }`}
                  aria-hidden="true"
                />
                <span>{content.nav.allDepartmentsLabel}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${megaMenuOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <span aria-hidden="true" className="h-5 w-px shrink-0 bg-[#dcd7cc]" />

              <nav
                aria-label={content.nav.mobileDepartmentsLabel}
                className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent_100%)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {content.nav.quickDepartments.map((dept) => (
                  <Link
                    key={dept.slug}
                    href={`/products?category=${dept.slug}`}
                    className="inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full border border-[#e3dfd5] bg-white px-3 text-[12px] font-medium text-[#3f3f46] shadow-2xs transition-all hover:border-[#c9a227] hover:bg-[#faf6ee] hover:text-[#111113]"
                  >
                    {dept.label}
                  </Link>
                ))}
              </nav>
            </div>

            <nav
              aria-label={content.footer.quickLinksHeading}
              className="flex shrink-0 items-center gap-1 rounded-full border border-[#e3dfd5] bg-white p-1 shadow-2xs"
            >
              {content.nav.links.slice(2).map((item) => {
                const isActive = pathname.startsWith(item.href);
                const isOffers = item.href === '/offers';
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-all ${
                      isActive
                        ? 'bg-[#18181b] text-white shadow-2xs'
                        : isOffers
                          ? 'text-[#9a7b16] hover:bg-[#faf6ee] hover:text-[#111113]'
                          : 'text-[#3f3f46] hover:bg-[#f5f3ee] hover:text-[#111113]'
                    }`}
                  >
                    {isOffers && !isActive ? (
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#c9a227]" />
                    ) : null}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Full-Width 4-Column Architectural Mega-Menu */}
          {megaMenuOpen ? (
            <div className="absolute inset-x-0 top-full z-50 border-t border-[#e6e3dc] bg-white shadow-[0_24px_60px_-12px_rgba(0,0,0,0.22)]">
              <div className="mx-auto grid max-w-7xl grid-cols-12 gap-8 px-6 py-7 lg:px-8">
                <div className="col-span-8 grid grid-cols-3 gap-8">
                  {content.nav.megaMenuColumns.map((column) => (
                    <div key={column.title}>
                      <p className="border-b border-[#eceae4] pb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#8a6d14]">
                        {column.title}
                      </p>
                      <ul className="mt-3 space-y-2">
                        {column.items.map((item) => (
                          <li key={item.slug}>
                            <Link
                              href={`/products?category=${item.slug}`}
                              onClick={() => setMegaMenuOpen(false)}
                              className="block text-[13px] font-medium text-[#3f3f46] transition-all hover:translate-x-0.5 hover:text-[#9a7b16]"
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
                    className="group flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[#e6e3dc] bg-[#f7f5f0] shadow-sm transition-all hover:border-[#c9a227] hover:shadow-md"
                  >
                    <div className="relative h-36 w-full overflow-hidden bg-[#18181b]">
                      <Image
                        src={content.home.showroomInteriorImage}
                        alt={content.home.showroomInteriorAlt}
                        fill
                        sizes="360px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-4">
                      <p className="text-sm font-semibold text-[#1d1d1f]">
                        {content.nav.megaPromoTitle}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#52525b]">
                        {content.nav.megaPromoSubtitle}
                      </p>
                      <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#9a7b16]">
                        <span>{content.nav.megaPromoCta}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen ? (
          <div className="max-h-[calc(100vh-116px)] overflow-y-auto border-t border-[#e6e3dc] bg-white px-4 py-5 shadow-lg lg:hidden">
            <nav aria-label={content.footer.quickLinksHeading} className="flex flex-col space-y-1">
              {content.nav.links.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-[#1d1d1f] transition-colors hover:bg-[#faf9f6]"
                >
                  {item.label}
                </Link>
              ))}
              {customer ? (
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-[#15803d] transition-colors hover:bg-[#faf9f6]"
                >
                  {content.nav.accountLabel}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAuthModal('login');
                  }}
                  className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#9a7b16] transition-colors hover:bg-[#faf9f6]"
                >
                  {content.checkoutPage.authOpenCta}
                </button>
              )}
            </nav>

            <div className="mt-4 border-t border-[#eceae4] pt-4">
              <p className="px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#8a6d14]">
                {content.nav.mobileDepartmentsLabel}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {content.categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/products?category=${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="truncate rounded-lg px-3 py-1.5 text-xs font-medium text-[#52525b] hover:bg-[#faf9f6] hover:text-[#1d1d1f]"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#eceae4] pt-4">
              <a
                href={content.contact.phoneHref}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#d6d3cb] bg-white px-4 text-xs font-semibold text-[#1d1d1f]"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{content.nav.callCta}</span>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#18181b] px-4 text-xs font-semibold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{content.nav.whatsappCta}</span>
              </a>
            </div>
          </div>
        ) : null}
      </header>
    </>
  );
}
