'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { ChevronDown, Heart, MapPin, Menu, MessageCircle, Phone, Search, X } from 'lucide-react';
import { useShortlist } from '@/components/products/ShortlistProvider';
import { content } from '@/content/site';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { items: shortlistItems, openDrawer } = useShortlist();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setShopOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    setShopOpen(false);
    if (trimmed) {
      router.push(`/products?q=${encodeURIComponent(trimmed)}`);
      return;
    }
    router.push('/products');
  }

  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#e5e7eb] bg-white/95 backdrop-blur-xl">
      {/* Top Announcement & Quick Contact Strip */}
      <div className="border-b border-[#efe7d6] bg-[#faf6ee] px-4 py-1.5 text-xs text-[#6e6e73]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <p className="truncate font-medium text-[#1d1d1f]">{content.nav.announcementText}</p>
          <div className="hidden shrink-0 items-center gap-4 sm:flex">
            <a
              href={content.contact.phoneHref}
              className="inline-flex items-center gap-1.5 font-semibold text-[#9a7b16] transition-colors hover:text-[#1d1d1f]"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{content.contact.phoneDisplay}</span>
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#15803d] transition-colors hover:text-[#166534]"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{content.nav.whatsappCta}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Storefront Header */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:gap-5 lg:px-8">
        <div className="flex items-center gap-4 lg:gap-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5 focus:outline-none">
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-[#111113] p-1 shadow-xs ring-1 ring-black/10">
              <Image
                src={content.brand.logoPath}
                alt={content.brand.logoAlt}
                width={38}
                height={38}
                className="h-full w-full object-contain"
                priority
              />
            </span>
            <span className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-[#1d1d1f]">
                {content.brand.name}
              </span>
              <span className="hidden text-[10px] font-medium text-[#6e6e73] xl:block">
                {content.contact.cityStatePin}
              </span>
            </span>
          </Link>

          <nav
            aria-label={content.footer.quickLinksHeading}
            className="hidden items-center gap-5 lg:flex"
          >
            <Link
              href="/"
              className={`relative py-1 text-sm font-medium transition-colors ${
                pathname === '/'
                  ? 'font-semibold text-[#1d1d1f]'
                  : 'text-[#6e6e73] hover:text-[#1d1d1f]'
              }`}
            >
              <span>{content.nav.links[0]?.label}</span>
              {pathname === '/' ? (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#c9a227]"
                />
              ) : null}
            </Link>

            {/* Oxygen-style Shop Category Mega-Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setShopOpen(true)}
              onMouseLeave={() => setShopOpen(false)}
            >
              <button
                type="button"
                aria-expanded={shopOpen}
                onClick={() => setShopOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 py-1 text-sm font-medium transition-colors ${
                  pathname.startsWith('/products')
                    ? 'font-semibold text-[#1d1d1f]'
                    : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                <span>{content.nav.shopDropdownLabel}</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              {shopOpen ? (
                <div className="absolute left-0 top-full z-50 w-[440px] rounded-2xl border border-[#e5e7eb] bg-white p-4 shadow-xl">
                  <div className="grid grid-cols-2 gap-1">
                    {content.categories.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/products?category=${cat.slug}`}
                        onClick={() => setShopOpen(false)}
                        className="rounded-lg px-3 py-1.5 text-xs font-medium text-[#1d1d1f] transition-colors hover:bg-[#faf6ee] hover:text-[#9a7b16]"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                  <div className="mt-3 border-t border-[#f0f0f3] pt-2.5">
                    <Link
                      href="/products"
                      onClick={() => setShopOpen(false)}
                      className="block rounded-lg bg-[#1d1d1f] px-3 py-2 text-center text-xs font-semibold text-white transition-colors hover:bg-[#333336]"
                    >
                      {content.nav.shopDropdownAllLabel}
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>

            {content.nav.links.slice(2).map((item) => {
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative py-1 text-sm font-medium transition-colors ${
                    isActive
                      ? 'font-semibold text-[#1d1d1f]'
                      : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#c9a227]"
                    />
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Center-Right Search Bar + Utility Actions */}
        <div className="hidden flex-1 items-center justify-end gap-3 md:flex">
          <form onSubmit={handleSearchSubmit} className="relative w-full max-w-sm">
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={content.nav.searchPlaceholder}
              aria-label={content.nav.searchButtonLabel}
              className="h-10 w-full rounded-xl border border-[#d2d2d7] bg-[#f8f8fa] pl-3.5 pr-10 text-xs text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#1d1d1f] focus:bg-white focus:outline-none sm:text-sm"
            />
            <button
              type="submit"
              aria-label={content.nav.searchButtonLabel}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6e6e73] hover:text-[#1d1d1f]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <Link
            href="/contact"
            className="hidden items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7] xl:inline-flex"
          >
            <MapPin className="h-4 w-4 text-[#9a7b16]" aria-hidden="true" />
            <span>{content.nav.storeLocatorLabel}</span>
          </Link>

          <button
            type="button"
            onClick={openDrawer}
            className="relative inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#e5e7eb] bg-white px-3 text-xs font-semibold text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7]"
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
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f5c518] px-1.5 text-[11px] font-bold text-[#111113]">
                {shortlistItems.length}
              </span>
            ) : null}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#15803d] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{content.nav.whatsappCta}</span>
          </a>
        </div>

        {/* Mobile Shortlist + Hamburger */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={openDrawer}
            aria-label={content.nav.shortlistLabel}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#d2d2d7] bg-white text-[#1d1d1f]"
          >
            <Heart
              className={
                shortlistItems.length > 0 ? 'h-4 w-4 fill-[#dc2626] text-[#dc2626]' : 'h-4 w-4'
              }
              aria-hidden="true"
            />
            {shortlistItems.length > 0 ? (
              <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f5c518] px-1 text-[10px] font-bold text-[#111113]">
                {shortlistItems.length}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? content.nav.menuCloseLabel : content.nav.menuOpenLabel}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] text-[#1d1d1f] transition-colors hover:bg-[#e8e8ed]"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-[#d2d2d7] bg-white px-4 py-5 shadow-lg lg:hidden">
          <form onSubmit={handleSearchSubmit} className="relative mb-4">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={content.nav.searchPlaceholder}
              aria-label={content.nav.searchButtonLabel}
              className="h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] pl-10 pr-4 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
            />
          </form>

          <nav aria-label={content.footer.quickLinksHeading} className="flex flex-col space-y-1">
            {content.nav.links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-base font-medium text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#e8e8ed] pt-4">
            <a
              href={content.contact.phoneHref}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#d2d2d7] bg-white px-4 text-sm font-semibold text-[#1d1d1f]"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>{content.nav.callCta}</span>
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#15803d] px-4 text-sm font-semibold text-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{content.nav.whatsappCta}</span>
            </a>
          </div>
        </div>
      ) : null}
    </header>
  );
}
