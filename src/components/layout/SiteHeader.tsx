'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Heart,
  LayoutGrid,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  X,
} from 'lucide-react';
import { useShortlist } from '@/components/products/ShortlistProvider';
import { content } from '@/content/site';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { items: shortlistItems, openDrawer } = useShortlist();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setMegaMenuOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    setMegaMenuOpen(false);
    if (trimmed) {
      router.push(`/products?q=${encodeURIComponent(trimmed)}`);
      return;
    }
    router.push('/products');
  }

  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);

  return (
    <>
      {/* Tier 1: Obsidian Showroom Utility Bar (scrolls naturally above sticky header) */}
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
        className="sticky top-0 z-40 w-full border-b border-[#e6e3dc] bg-white/95 backdrop-blur-md"
      >
        {/* Tier 2: Brand Lockup + Generous Center Search + Utility Actions */}
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-3 focus:outline-none">
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-[#18181b] p-1 ring-1 ring-black/10">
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
            <span className="flex flex-col">
              <span className="text-base font-semibold tracking-tight text-[#1d1d1f] sm:text-lg">
                {content.brand.name}
              </span>
              <span className="hidden text-[11px] font-medium text-[#6e6e73] sm:block">
                {content.nav.brandTagline}
              </span>
            </span>
          </Link>

          {/* Desktop/Tablet Wide Centered Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative hidden max-w-xl flex-1 md:block">
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={content.nav.searchPlaceholder}
              aria-label={content.nav.searchButtonLabel}
              className="h-10 w-full rounded-lg border border-[#d6d3cb] bg-[#f8f7f4] pl-4 pr-11 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] transition-colors focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label={content.nav.searchButtonLabel}
              className="absolute right-1.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#52525b] transition-colors hover:bg-[#ece9e1] hover:text-[#1d1d1f]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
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

            <button
              type="button"
              onClick={openDrawer}
              aria-label={content.nav.shortlistLabel}
              className="relative inline-flex h-10 items-center gap-2 rounded-lg border border-[#e6e3dc] bg-white px-3 text-xs font-semibold text-[#1d1d1f] transition-colors hover:border-[#1d1d1f]/30 hover:bg-[#faf9f6]"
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

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-10 items-center gap-1.5 rounded-lg bg-[#18181b] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#15803d] sm:inline-flex"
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

        {/* Mobile Quick Search Bar */}
        <div className="border-t border-[#f0eee8] bg-[#faf9f6] px-4 py-2 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={content.nav.searchPlaceholder}
              aria-label={content.nav.searchButtonLabel}
              className="h-9 w-full rounded-lg border border-[#d6d3cb] bg-white pl-9 pr-3 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#1d1d1f] focus:outline-none"
            />
          </form>
        </div>

        {/* Tier 3: Architectural Department & Store Navigation Row */}
        <div className="relative hidden border-t border-[#f0eee8] bg-white lg:block">
          <div className="mx-auto flex h-11 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-5">
              <button
                type="button"
                aria-expanded={megaMenuOpen}
                onMouseEnter={() => setMegaMenuOpen(true)}
                onClick={() => setMegaMenuOpen((prev) => !prev)}
                className={`inline-flex h-11 shrink-0 items-center gap-2 text-[13px] font-semibold transition-colors ${
                  megaMenuOpen || pathname.startsWith('/products')
                    ? 'text-[#1d1d1f]'
                    : 'text-[#3f3f46] hover:text-[#1d1d1f]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5 text-[#9a7b16]" aria-hidden="true" />
                <span>{content.nav.allDepartmentsLabel}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${megaMenuOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <span aria-hidden="true" className="h-4 w-px shrink-0 bg-[#e5e2dc]" />

              <nav
                aria-label={content.nav.mobileDepartmentsLabel}
                className="flex min-w-0 items-center gap-5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {content.nav.quickDepartments.map((dept) => (
                  <Link
                    key={dept.slug}
                    href={`/products?category=${dept.slug}`}
                    className="shrink-0 whitespace-nowrap text-[13px] font-medium text-[#52525b] transition-colors hover:text-[#1d1d1f]"
                  >
                    {dept.label}
                  </Link>
                ))}
              </nav>
            </div>

            <nav
              aria-label={content.footer.quickLinksHeading}
              className="flex shrink-0 items-center gap-5"
            >
              {content.nav.links.slice(2).map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative flex h-11 items-center text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'font-semibold text-[#1d1d1f]'
                        : 'text-[#52525b] hover:text-[#1d1d1f]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#c9a227]"
                      />
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Full-Width 4-Column Architectural Mega-Menu */}
          {megaMenuOpen ? (
            <div className="absolute inset-x-0 top-full z-50 border-t border-[#e6e3dc] bg-white shadow-xl">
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
                              className="block text-[13px] font-medium text-[#3f3f46] transition-colors hover:text-[#9a7b16]"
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
                    className="group flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[#e6e3dc] bg-[#f7f5f0] transition-colors hover:border-[#c9a227]"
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
