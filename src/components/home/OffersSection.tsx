import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Calendar } from 'lucide-react';
import { content } from '@/content/site';
import { getActiveOffers, type OfferItem } from '@/data/sample-catalog';

function formatOfferDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(isoDate));
}

interface OffersSectionProps {
  offers?: OfferItem[];
}

export function OffersSection({ offers }: OffersSectionProps) {
  const activeOffers = offers ?? getActiveOffers();
  if (activeOffers.length === 0) {
    return null;
  }

  return (
    <section className="border-t border-[#e8e8ed] bg-[#f5f5f7] py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
              {content.home.offersEyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1d1d1f] sm:text-3xl">
              {content.home.offersTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#6e6e73] sm:text-base">
              {content.home.offersSubtitle}
            </p>
          </div>
          <Link
            href="/offers"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#1d1d1f] transition-colors hover:text-[#9a7b16]"
          >
            <span>{content.home.offersViewAll}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {activeOffers.map((offer) => (
            <article
              key={offer.id}
              className="flex flex-col overflow-hidden rounded-3xl border border-[#e8e8ed] bg-white shadow-xs transition-all duration-300 hover:shadow-md"
            >
              <div className="relative aspect-[16/7] w-full overflow-hidden bg-[#f5f5f7]">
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
                <h3 className="text-xl font-semibold tracking-tight text-[#1d1d1f]">
                  {offer.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6e6e73]">{offer.subtitle}</p>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-6">
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6e6e73]">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{content.offersPage.activeUntilPrefix}</span>
                    <span className="font-semibold text-[#1d1d1f]">
                      {formatOfferDate(offer.endDate)}
                    </span>
                  </div>
                  <Link
                    href={offer.ctaHref}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#333336]"
                  >
                    <span>{offer.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
