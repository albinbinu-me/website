import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Calendar } from 'lucide-react';
import { content } from '@/content/site';
import { getActiveOffersFromCms } from '@/lib/cms';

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

  return (
    <div className="bg-[#f7f4ec] py-10 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl border-b border-[#eae5d9] pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a44a1d]">
            {content.offersPage.eyebrow}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1e1b16] sm:text-5xl">
            {content.offersPage.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#6b655b] sm:text-base">
            {content.offersPage.subtitle}
          </p>
        </div>

        {offers.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-[#eae5d9] bg-white px-6 py-16 text-center">
            <h2 className="font-serif text-xl font-semibold text-[#1e1b16]">
              {content.offersPage.emptyTitle}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#6b655b]">
              {content.offersPage.emptyDescription}
            </p>
          </div>
        ) : (
          <div className="mt-10 space-y-6">
            {offers.map((offer, idx) => {
              const isSpotlight = idx === 0;
              return (
                <article
                  key={offer.id}
                  className={`group overflow-hidden rounded-3xl border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
                    isSpotlight
                      ? 'border-[#343d32] bg-[#343d32] text-white'
                      : 'border-[#eae5d9] bg-white text-[#1e1b16]'
                  }`}
                >
                  <Link
                    href={`/offers/${offer.slug}`}
                    className="grid grid-cols-1 items-center lg:grid-cols-12"
                  >
                    <div className="space-y-4 p-7 sm:p-10 lg:col-span-6">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ${
                          isSpotlight ? 'bg-white/15 text-[#f1ecdf]' : 'bg-[#efe9db] text-[#a44a1d]'
                        }`}
                      >
                        {offer.badge}
                      </span>
                      <h2 className="font-serif text-2xl font-semibold tracking-tight sm:text-4xl">
                        {offer.title}
                      </h2>
                      <p
                        className={`text-sm leading-relaxed sm:text-base ${
                          isSpotlight ? 'text-white/85' : 'text-[#6b655b]'
                        }`}
                      >
                        {offer.subtitle}
                      </p>

                      <div className="flex flex-wrap items-center gap-4 pt-2">
                        <span
                          className={`inline-flex h-11 items-center gap-2 rounded-full px-6 text-xs font-semibold transition-colors ${
                            isSpotlight
                              ? 'bg-[#a44a1d] text-white group-hover:bg-[#8d3e17]'
                              : 'bg-[#1e1b16] text-white group-hover:bg-[#a44a1d]'
                          }`}
                        >
                          <span>{content.offersPage.viewOfferCta}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs ${
                            isSpotlight ? 'text-white/80' : 'text-[#6b655b]'
                          }`}
                        >
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{content.offersPage.activeUntilPrefix}</span>
                          <span className="font-semibold">{formatDate(offer.endDate)}</span>
                        </span>
                      </div>
                    </div>

                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f1ecdf] lg:col-span-6 lg:aspect-auto lg:h-full lg:min-h-[300px]">
                      <Image
                        src={offer.desktopBanner}
                        alt={offer.bannerAlt}
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                        priority={idx < 2}
                      />
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
