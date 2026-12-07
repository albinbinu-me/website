'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { content } from '@/content/site';
import type { CmsCategory } from '@/lib/cms';

interface CategorySectionProps {
  categories?: CmsCategory[];
}

const FEATURED_HOME_SLUGS = new Set([
  'clocks',
  'mirrors',
  'flooring',
  'wall-paneling',
  'grass',
  'drain-cell',
  'outdoor-furniture',
  'partitions',
  'lamps',
  'buddha',
  'fountains',
  'garden-fence',
  'gifts',
  'room-fragrance',
  'metal-decor',
  'islamic-decor',
  'paintings',
  'vases',
]);

export function CategorySection({ categories = [...content.categories] }: CategorySectionProps) {
  const [showAll, setShowAll] = useState(false);
  const sortedCategories = [...categories].sort((a, b) => a.order - b.order);

  const visibleCategories = showAll
    ? sortedCategories
    : sortedCategories
        .filter((cat) => FEATURED_HOME_SLUGS.has(cat.slug))
        .concat(sortedCategories.filter((cat) => !FEATURED_HOME_SLUGS.has(cat.slug)))
        .slice(0, 18);

  return (
    <section className="border-t border-[#f0f0f3] bg-white py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
              {content.home.categoriesEyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#1d1d1f] sm:text-3xl">
              {content.home.categoriesTitle}
            </h2>
            <p className="mt-1 text-xs text-[#6e6e73] sm:text-sm">
              {content.home.categoriesSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {sortedCategories.length > 18 ? (
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#d2d2d7] bg-[#faf9f6] px-4 text-xs font-semibold text-[#1d1d1f] transition-colors hover:border-[#c9a227] hover:bg-white"
              >
                <span>
                  {showAll
                    ? content.home.categoriesShowLessLabel
                    : content.home.categoriesShowAllLabel}
                </span>
                {showAll ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            ) : null}
            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d1d1f] transition-colors hover:text-[#9a7b16] sm:text-sm"
            >
              <span>{content.home.categoriesViewAll}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Multi-Row Department Grid Highlighting Classic & Architectural Lines */}
        <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {visibleCategories.map((category) => (
            <Link
              key={category.slug}
              href={`/products?category=${category.slug}`}
              className="group flex flex-col items-center rounded-xl border border-[#e6e3dc] bg-[#faf9f6] p-3 shadow-[0_6px_18px_rgba(0,0,0,0.06)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#c9a227]/60 hover:bg-white hover:shadow-[0_16px_32px_rgba(0,0,0,0.12)]"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-white">
                <Image
                  src={category.image}
                  alt={category.imageAlt}
                  fill
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 180px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <h3 className="mt-2.5 line-clamp-1 text-center text-xs font-semibold text-[#1d1d1f] sm:text-sm">
                {category.name}
              </h3>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
