'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { content } from '@/content/site';
import type { CmsCategory } from '@/lib/cms';

interface CategorySectionProps {
  categories?: CmsCategory[];
}

export function CategorySection({ categories = [...content.categories] }: CategorySectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const sortedCategories = [...categories].sort((a, b) => a.order - b.order);

  function scrollByDirection(direction: -1 | 1) {
    if (!scrollRef.current) {
      return;
    }
    scrollRef.current.scrollBy({
      left: direction * 460,
      behavior: 'smooth',
    });
  }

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
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-1.5 sm:flex">
              <button
                type="button"
                onClick={() => scrollByDirection(-1)}
                aria-label={content.home.scrollPrevLabel}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollByDirection(1)}
                aria-label={content.home.scrollNextLabel}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d1d1f] transition-colors hover:text-[#9a7b16] sm:text-sm"
            >
              <span>{content.home.categoriesViewAll}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Horizontal Scrollable Category Strip */}
        <div
          ref={scrollRef}
          className="mt-6 flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {sortedCategories.map((category) => (
            <Link
              key={category.slug}
              href={`/products?category=${category.slug}`}
              className="group flex w-36 shrink-0 snap-start flex-col items-center rounded-xl border border-[#e6e3dc] bg-[#faf9f6] p-3 shadow-[0_6px_18px_rgba(0,0,0,0.06)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#c9a227]/60 hover:bg-white hover:shadow-[0_16px_32px_rgba(0,0,0,0.12)] sm:w-40"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-white">
                <Image
                  src={category.image}
                  alt={category.imageAlt}
                  fill
                  sizes="160px"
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
