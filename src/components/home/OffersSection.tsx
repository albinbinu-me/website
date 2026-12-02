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

  const [leadOffer, ...secondaryOffers] = activeOffers;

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

        {/* Flagship Full-Width Promotional Banner Image */}
        {leadOffer ? (
          <article className="group relative mt-8 overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#111113] shadow-[0_12px_30px_rgba(0,0,0,0.14)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_46px_rgba(0,0,0,0.22)]">
            <Link
              href={leadOffer.ctaHref}
              className="relative block aspect-[4/3] w-full sm:aspect-[21/9]"
            >
              {leadOffer.mobileBanner && leadOffer.mobileBanner !== leadOffer.desktopBanner ? (
                <>
                  <Image
                    src={leadOffer.desktopBanner}
                    alt={leadOffer.bannerAlt}
                    fill
                    sizes="(max-width: 1280px) 100vw, 1280px"
                    className="hidden object-cover transition-transform duration-700 group-hover:scale-[1.02] sm:block"
                  />
                  <Image
                    src={leadOffer.mobileBanner}
                    alt={leadOffer.bannerAlt}
                    fill
                    sizes="(max-width: 639px) 100vw, 1280px"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.02] sm:hidden"
                  />
                </>
              ) : (
                <Image
                  src={leadOffer.desktopBanner}
                  alt={leadOffer.bannerAlt}
                  fill
                  sizes="(max-width: 1280px) 100vw, 1280px"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent sm:bg-gradient-to-r sm:from-black/80 sm:via-black/40 sm:to-transparent"
              />

              <div className="relative flex h-full flex-col justify-end p-6 text-white sm:max-w-xl sm:justify-center sm:p-10 lg:p-12">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#f5c518]">
                  {leadOffer.badge}
                </p>
                <h3 className="mt-2.5 text-2xl font-semibold tracking-tight sm:text-3xl lg:text-4xl">
                  {leadOffer.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/85 sm:line-clamp-3 sm:text-base">
                  {leadOffer.subtitle}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <span className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-5 text-xs font-semibold text-[#111113] transition-colors group-hover:bg-[#f5c518]">
                    <span>{leadOffer.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{content.offersPage.activeUntilPrefix}</span>
                    <span className="font-semibold text-white">
                      {formatOfferDate(leadOffer.endDate)}
                    </span>
                  </span>
                </div>
              </div>
            </Link>
          </article>
        ) : null}

        {/* Secondary Offer & Event Banners */}
        {secondaryOffers.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {secondaryOffers.map((offer) => (
              <article
                key={offer.id}
                className="group relative overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#111113] shadow-[0_10px_28px_rgba(0,0,0,0.12)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_42px_rgba(0,0,0,0.2)]"
              >
                <Link href={offer.ctaHref} className="relative block aspect-[16/9] w-full">
                  {offer.mobileBanner && offer.mobileBanner !== offer.desktopBanner ? (
                    <>
                      <Image
                        src={offer.desktopBanner}
                        alt={offer.bannerAlt}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="hidden object-cover transition-transform duration-700 group-hover:scale-105 sm:block"
                      />
                      <Image
                        src={offer.mobileBanner}
                        alt={offer.bannerAlt}
                        fill
                        sizes="(max-width: 639px) 100vw, 50vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-105 sm:hidden"
                      />
                    </>
                  ) : (
                    <Image
                      src={offer.desktopBanner}
                      alt={offer.bannerAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent"
                  />

                  <div className="relative flex h-full flex-col justify-between p-6 text-white">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f5c518]">
                        {offer.badge}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/80">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        <span>{formatOfferDate(offer.endDate)}</span>
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-semibold tracking-tight">{offer.title}</h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/85 sm:text-sm">
                        {offer.subtitle}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#f5c518] transition-transform group-hover:translate-x-0.5">
                        <span>{offer.ctaLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
