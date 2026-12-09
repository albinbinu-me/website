import Image from 'next/image';
import Link from 'next/link';
import { content } from '@/content/site';
import { getActiveOffers, type OfferItem } from '@/data/sample-catalog';

interface OffersSectionProps {
  offers?: OfferItem[];
}

export function OffersSection({ offers }: OffersSectionProps) {
  const activeOffers = offers ?? getActiveOffers();
  const spotlight =
    activeOffers.find((o) => o.slug.includes('turf') || o.slug.includes('balcony')) ??
    activeOffers[0];

  const badgeText = spotlight
    ? `${spotlight.badge.toUpperCase()} · ${content.home.seasonalSpotlightBadge.split('·')[1]?.trim() || 'IN SHOWROOM'}`
    : content.home.seasonalSpotlightBadge;
  const titleText = spotlight ? spotlight.title : content.home.seasonalSpotlightTitle;
  const descText = spotlight ? spotlight.subtitle : content.home.seasonalSpotlightDesc;
  const ctaHref = spotlight ? `/offers/${spotlight.slug}` : '/products?category=grass';
  const ctaLabel = content.home.seasonalSpotlightCta;
  const imageUrl = spotlight?.desktopBanner || content.home.seasonalSpotlightImage;
  const imageAlt = spotlight?.bannerAlt || content.home.seasonalSpotlightTitle;

  return (
    <section className="bg-[#f7f4ec] py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-[28px] bg-[#343d32] p-7 text-white shadow-[0_24px_60px_-20px_rgba(30,27,22,0.28)] sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d6cfc1]">
                {badgeText}
              </p>
              <h2 className="mt-3 font-serif text-3xl font-medium leading-[1.12] tracking-tight text-white sm:text-4xl">
                {titleText}
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/80">{descText}</p>
              <div className="mt-7">
                <Link
                  href={ctaHref}
                  className="inline-flex h-10 items-center justify-center rounded-full bg-[#f7f4ec] px-6 text-xs font-semibold text-[#1e1b16] transition-colors hover:bg-white"
                >
                  {ctaLabel}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#465143]">
                <Image
                  src={imageUrl}
                  alt={imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
