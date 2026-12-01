'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Menu, MessageCircle, Phone, Search, X } from 'lucide-react';
import { content } from '@/content/site';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    if (trimmed) {
      router.push(`/products?q=${encodeURIComponent(trimmed)}`);
      return;
    }
    router.push('/products');
  }

  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#d2d2d7]/70 bg-white/90 backdrop-blur-xl">
      <div className="border-b border-[#e8e8ed] bg-[#f5f5f7] px-4 py-1.5 text-xs text-[#6e6e73]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <p className="truncate font-medium text-[#1d1d1f]">{content.nav.announcementText}</p>
          <div className="hidden shrink-0 items-center gap-4 sm:flex">
            <a
              href={content.contact.phoneHref}
              className="inline-flex items-center gap-1.5 font-medium text-[#1d1d1f] transition-colors hover:text-[#9a7b16]"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{content.contact.phoneDisplay}</span>
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#15803d] transition-colors hover:text-[#166534]"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{content.nav.whatsappCta}</span>
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-3 focus:outline-none">
          <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-[#111113] p-1 shadow-sm ring-1 ring-black/10">
            <Image
              src={content.brand.logoPath}
              alt={content.brand.logoAlt}
              width={40}
              height={40}
              className="h-full w-full object-contain"
              priority
            />
          </span>
          <span className="flex flex-col">
            <span className="text-base font-semibold tracking-tight text-[#1d1d1f] sm:text-lg">
              {content.brand.name}
            </span>
            <span className="hidden text-[11px] font-medium text-[#6e6e73] sm:block">
              {content.contact.cityStatePin}
            </span>
          </span>
        </Link>

        <nav
          aria-label={content.footer.quickLinksHeading}
          className="hidden items-center gap-6 lg:flex"
        >
          {content.nav.links.map((item) => {
            const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1 text-sm font-medium transition-colors ${
                  isActive ? 'font-semibold text-[#1d1d1f]' : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                <span>{item.label}</span>
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#9a7b16]"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="hidden flex-1 items-center justify-end gap-3 md:flex lg:max-w-md">
          <form onSubmit={handleSearchSubmit} className="relative w-full max-w-xs">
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
              className="h-9 w-full rounded-full border border-[#d2d2d7] bg-[#f5f5f7] pl-9 pr-3 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
            />
          </form>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#333336]"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{content.nav.whatsappCta}</span>
          </a>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? content.nav.menuCloseLabel : content.nav.menuOpenLabel}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#d2d2d7] bg-[#f5f5f7] text-[#1d1d1f] transition-colors hover:bg-[#e8e8ed] lg:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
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
              className="h-11 w-full rounded-full border border-[#d2d2d7] bg-[#f5f5f7] pl-10 pr-4 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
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
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#d2d2d7] bg-white px-4 text-sm font-semibold text-[#1d1d1f]"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>{content.nav.callCta}</span>
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#15803d] px-4 text-sm font-semibold text-white"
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
