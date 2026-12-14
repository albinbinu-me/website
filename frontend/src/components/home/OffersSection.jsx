import React from 'react';
import { Link } from 'react-router-dom';
import { content, offers } from '../../content/site';

const OffersSection = () => {
  const spotlight =
    offers.find((o) => o.slug.includes('turf') || o.slug.includes('balcony')) || offers[0];

  const badgeText = spotlight
    ? `${spotlight.badge.toUpperCase()} · IN SHOWROOM`
    : content.home.seasonalSpotlightBadge;
  const titleText = spotlight ? spotlight.title : content.home.seasonalSpotlightTitle;
  const descText = spotlight ? spotlight.subtitle : content.home.seasonalSpotlightDesc;
  const ctaHref = '/products?category=grass';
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
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to={ctaHref}
                  className="inline-flex h-10 items-center justify-center rounded-full bg-[#f7f4ec] px-6 text-xs font-semibold text-[#1e1b16] transition-colors hover:bg-white"
                >
                  {ctaLabel}
                </Link>
                <Link
                  to="/offers"
                  className="inline-flex h-10 items-center justify-center rounded-full border border-white/30 px-6 text-xs font-semibold text-white transition-colors hover:border-white hover:bg-white/10"
                >
                  {content.home.offersViewAll}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#465143]">
                <img src={imageUrl} alt={imageAlt} className="h-full w-full object-cover" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default OffersSection;
