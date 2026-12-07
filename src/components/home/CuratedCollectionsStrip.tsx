import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { content } from '@/content/site';

interface CardVisualStyle {
  image: string;
  gradient: string;
  accentPill: string;
}

const POSTER_THEMES: Record<string, CardVisualStyle> = {
  clocks: {
    image: '/images/products/clock-solar-leaf.jpg',
    gradient: 'from-[#7c2d12]/95 via-[#7c2d12]/60 to-black/15',
    accentPill: 'bg-[#f59e0b] text-[#111113]',
  },
  flooring: {
    image: '/images/categories/cat-flooring.svg',
    gradient: 'from-[#3f2e18]/95 via-[#78350f]/60 to-black/10',
    accentPill: 'bg-[#fde68a] text-[#451a03]',
  },
  'wall-paneling': {
    image: '/images/categories/cat-wall-paneling.svg',
    gradient: 'from-[#1e293b]/95 via-[#475569]/60 to-black/10',
    accentPill: 'bg-[#fbbf24] text-[#111113]',
  },
  grass: {
    image: '/images/banners/promo-turf-draincell.jpg',
    gradient: 'from-[#022c22]/95 via-[#065f46]/55 to-black/15',
    accentPill: 'bg-[#34d399] text-[#022c22]',
  },
  lamps: {
    image: '/images/products/lamp-zen-petal-driftwood.jpg',
    gradient: 'from-[#451a03]/95 via-[#92400e]/55 to-black/15',
    accentPill: 'bg-[#fde047] text-[#111113]',
  },
  buddha: {
    image: '/images/products/buddha-sandstone-gold.jpg',
    gradient: 'from-[#3b0764]/95 via-[#6b21a8]/55 to-black/15',
    accentPill: 'bg-[#e9d5ff] text-[#2e1065]',
  },
  partitions: {
    image: '/images/categories/cat-partitions.svg',
    gradient: 'from-[#172554]/95 via-[#1e3a8a]/55 to-black/15',
    accentPill: 'bg-[#bfdbfe] text-[#172554]',
  },
  mirrors: {
    image: '/images/categories/cat-mirrors.svg',
    gradient: 'from-[#881337]/95 via-[#9f1239]/55 to-black/15',
    accentPill: 'bg-[#fda4af] text-[#4c0519]',
  },
  'outdoor-furniture': {
    image: '/images/categories/cat-outdoor-furniture.svg',
    gradient: 'from-[#14532d]/95 via-[#166534]/55 to-black/15',
    accentPill: 'bg-[#86efac] text-[#14532d]',
  },
  'vertical-wall-plants': {
    image: '/images/products/vertical-wall-3d-botanical.jpg',
    gradient: 'from-[#0f172a]/95 via-[#115e59]/60 to-black/15',
    accentPill: 'bg-[#5eead4] text-[#042f2e]',
  },
  gifts: {
    image: '/images/categories/cat-gifts.svg',
    gradient: 'from-[#7f1d1d]/95 via-[#b91c1c]/55 to-black/15',
    accentPill: 'bg-[#fef08a] text-[#7f1d1d]',
  },
  'room-fragrance': {
    image: '/images/categories/cat-room-fragrance.svg',
    gradient: 'from-[#431407]/95 via-[#9a3412]/55 to-black/15',
    accentPill: 'bg-[#fed7aa] text-[#431407]',
  },
};

const DEFAULT_THEME: CardVisualStyle = {
  image: '/images/banners/hero-showroom-living.jpg',
  gradient: 'from-[#18181b]/95 via-[#18181b]/55 to-black/15',
  accentPill: 'bg-[#f5c518] text-[#111113]',
};

export function CuratedCollectionsStrip() {
  return (
    <section className="border-t border-[#e8e8ed] bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
              {content.home.curatedEyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#1d1d1f] sm:text-3xl">
              {content.home.curatedTitle}
            </h2>
            <p className="mt-1 text-xs text-[#6e6e73] sm:text-sm">{content.home.curatedSubtitle}</p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d1d1f] transition-colors hover:text-[#9a7b16] sm:text-sm"
          >
            <span>{content.home.featuredViewAll}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {content.home.curatedCollections.map((item) => {
            const theme = POSTER_THEMES[item.slug] ?? DEFAULT_THEME;
            return (
              <Link
                key={item.slug}
                href={`/products?category=${item.slug}`}
                className="group relative flex min-h-[270px] flex-col justify-between overflow-hidden rounded-xl bg-[#18181b] p-4 text-white shadow-[0_12px_28px_-6px_rgba(0,0,0,0.28)] transition-all duration-300 ease-out hover:-translate-y-1.5 hover:scale-[1.03] hover:shadow-[0_24px_48px_-8px_rgba(0,0,0,0.44)] hover:ring-2 hover:ring-[#f5c518] sm:min-h-[300px]"
              >
                <Image
                  src={theme.image}
                  alt={item.title}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 17vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                />
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 bg-gradient-to-t ${theme.gradient}`}
                />

                <div className="relative z-10">
                  <span
                    className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-xs ${theme.accentPill}`}
                  >
                    {item.badge}
                  </span>
                </div>

                <div className="relative z-10 mt-auto">
                  <h3 className="text-base font-bold leading-snug tracking-tight text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-white/85">
                    {item.subtitle}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#f5c518] transition-transform duration-200 group-hover:translate-x-1">
                    <span>{content.home.curatedCtaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
