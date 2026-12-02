import Image from 'next/image';
import Link from 'next/link';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { content } from '@/content/site';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export function SiteFooter() {
  const currentYear = new Date().getFullYear();
  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);
  const highlightedCategories = content.categories.slice(0, 6);

  return (
    <footer className="border-t border-[#d2d2d7] bg-[#f5f5f7] text-[#1d1d1f]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-[#18181b] p-1.5 shadow-sm">
                <Image
                  src={content.brand.logoPath}
                  alt={content.brand.logoAlt}
                  width={42}
                  height={42}
                  className="h-full w-full object-contain"
                  unoptimized
                />
              </span>
              <span className="text-lg font-semibold tracking-tight text-[#1d1d1f]">
                {content.brand.name}
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-[#6e6e73]">{content.footer.aboutSummary}</p>
            <p className="inline-flex rounded-full border border-[#d2d2d7] bg-white px-3 py-1 text-xs font-medium text-[#1d1d1f]">
              {content.footer.noCheckoutNote}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6e6e73]">
              {content.footer.quickLinksHeading}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {content.nav.links.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[#1d1d1f]/80 transition-colors hover:text-[#1d1d1f] hover:underline"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6e6e73]">
              {content.footer.categoriesHeading}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {highlightedCategories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/products?category=${category.slug}`}
                    className="text-[#1d1d1f]/80 transition-colors hover:text-[#1d1d1f] hover:underline"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6e6e73]">
              {content.footer.visitHeading}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-[#1d1d1f]/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6e6e73]" aria-hidden="true" />
                <span>{content.contact.addressLine1}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#6e6e73]" aria-hidden="true" />
                <span>{content.contact.hoursValue}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#6e6e73]" aria-hidden="true" />
                <a href={content.contact.phoneHref} className="hover:underline">
                  {content.contact.phoneDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#6e6e73]" aria-hidden="true" />
                <a href={content.contact.emailHref} className="hover:underline">
                  {content.contact.email}
                </a>
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#15803d] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{content.footer.whatsappDirectCta}</span>
              </a>
              <a
                href={content.contact.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-full border border-[#d2d2d7] bg-white px-4 py-2 text-xs font-semibold text-[#1d1d1f] transition-colors hover:bg-[#e8e8ed]"
              >
                {content.home.showroomDirectionsCta}
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#d2d2d7] pt-6 text-xs text-[#6e6e73] sm:flex-row sm:items-center">
          <p className="flex flex-wrap items-center gap-1">
            <span>{content.footer.copyrightPrefix}</span>
            <span>{currentYear}</span>
            <span>{content.footer.copyrightSuffix}</span>
          </p>
          <div className="flex items-center gap-5">
            <a
              href={content.contact.socials.instagramHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#1d1d1f]/80 hover:text-[#1d1d1f]"
            >
              {content.contact.socials.instagramLabel}
            </a>
            <a
              href={content.contact.socials.facebookHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#1d1d1f]/80 hover:text-[#1d1d1f]"
            >
              {content.contact.socials.facebookLabel}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
