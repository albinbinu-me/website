import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Calendar } from 'lucide-react';
import { content } from '@/content/site';
import { getActiveOffersFromCms } from '@/lib/cms';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export const revalidate = 180;

export const metadata: Metadata = {
  title: content.seo.pages.offers.title,
  description: content.seo.pages.offers.description,
};

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

export default async function OffersPage() {
  const offers = await getActiveOffersFromCms();
  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);

  return (
    <div className="bg-white py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
            {content.offersPage.eyebrow}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl">
            {content.offersPage.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#6e6e73] sm:text-base">
            {content.offersPage.subtitle}
          </p>
        </div>

        {offers.length === 0 ? (
          <div className="rounded-3xl border border-[#e8e8ed] bg-[#f5f5f7] px-6 py-16 text-center">
            <h2 className="text-lg font-semibold text-[#1d1d1f]">
              {content.offersPage.emptyTitle}
            </h2>
            <p className="mt-2 text-sm text-[#6e6e73]">{content.offersPage.emptyDescription}</p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex h-11 items-center rounded-full bg-[#15803d] px-6 text-xs font-semibold text-white"
            >
              {content.nav.whatsappCta}
            </a>
          </div>
        ) : (
          <div className="space-y-8">
            {offers.map((offer, idx) => (
              <article
                key={offer.id}
                className="group relative overflow-hidden rounded-[2rem] border border-[#e8e8ed] bg-[#111113] shadow-sm"
              >
                <Link
                  href={`/offers/${offer.slug}`}
                  className={`relative block w-full ${
                    idx === 0 ? 'aspect-[4/3] sm:aspect-[21/9]' : 'aspect-[4/3] sm:aspect-[21/8]'
                  }`}
                >
                  <Image
                    src={offer.desktopBanner}
                    alt={offer.bannerAlt}
                    fill
                    sizes="(max-width: 1280px) 100vw, 1280px"
                    className="hidden object-cover transition-transform duration-700 group-hover:scale-[1.02] sm:block"
                  />
                  <Image
                    src={offer.mobileBanner || offer.desktopBanner}
                    alt={offer.bannerAlt}
                    fill
                    sizes="100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.02] sm:hidden"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15 sm:bg-gradient-to-r sm:from-black/85 sm:via-black/55 sm:to-transparent"
                  />

                  <div className="relative flex h-full flex-col justify-end p-6 text-white sm:max-w-2xl sm:justify-center sm:p-10 lg:p-12">
                    <span className="inline-flex w-fit items-center rounded-full bg-[#f5c518] px-3.5 py-1 text-xs font-semibold text-[#111113]">
                      {offer.badge}
                    </span>
                    <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
                      {offer.title}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/85 sm:text-base">
                      {offer.subtitle}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-4">
                      <span className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-semibold text-[#111113] transition-colors group-hover:bg-[#f5c518]">
                        <span>{content.offersPage.viewOfferCta}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs text-white/85">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{content.offersPage.activeUntilPrefix}</span>
                        <span className="font-semibold text-white">
                          {formatDate(offer.endDate)}
                        </span>
                      </span>
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
