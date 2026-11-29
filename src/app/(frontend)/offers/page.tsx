import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Calendar } from 'lucide-react';
import { content } from '@/content/site';
import { getActiveOffersFromCms } from '@/lib/cms';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export const revalidate = 1800;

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
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {offers.map((offer) => (
              <article
                key={offer.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-[#e8e8ed] bg-[#f5f5f7] transition-all hover:shadow-md"
              >
                <div className="relative aspect-[16/8] w-full overflow-hidden bg-white">
                  <Image
                    src={offer.desktopBanner}
                    alt={offer.bannerAlt}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover"
                  />
                  <span className="absolute left-4 top-4 rounded-full bg-[#111113] px-3 py-1 text-xs font-semibold text-[#f5c518]">
                    {offer.badge}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h2 className="text-2xl font-semibold tracking-tight text-[#1d1d1f]">
                    {offer.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#6e6e73]">{offer.subtitle}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-6">
                    <div className="inline-flex items-center gap-1.5 text-xs text-[#6e6e73]">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{content.offersPage.activeUntilPrefix}</span>
                      <span className="font-semibold text-[#1d1d1f]">
                        {formatDate(offer.endDate)}
                      </span>
                    </div>
                    <Link
                      href={`/offers/${offer.slug}`}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-5 text-xs font-semibold text-white hover:bg-[#333336]"
                    >
                      <span>{content.offersPage.viewOfferCta}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
