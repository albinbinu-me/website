import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { content } from '@/content/site';
import type { CmsCategory } from '@/lib/cms';

interface CategorySectionProps {
  categories?: CmsCategory[];
}

export function CategorySection({ categories = [...content.categories] }: CategorySectionProps) {
  const sortedCategories = [...categories].sort((a, b) => a.order - b.order);

  return (
    <section className="border-t border-[#f0f0f3] bg-white py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
              {content.home.categoriesEyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1d1d1f] sm:text-3xl">
              {content.home.categoriesTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#6e6e73] sm:text-base">
              {content.home.categoriesSubtitle}
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#1d1d1f] transition-colors hover:text-[#9a7b16]"
          >
            <span>{content.home.categoriesViewAll}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
          {sortedCategories.map((category) => (
            <Link
              key={category.slug}
              href={`/products?category=${category.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#e8e8ed] bg-[#f5f5f7] p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#d2d2d7] hover:bg-white hover:shadow-sm"
            >
              <div className="relative aspect-square overflow-hidden rounded-xl bg-white">
                <Image
                  src={category.image}
                  alt={category.imageAlt}
                  fill
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 14vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <h3 className="mt-3 text-center text-sm font-semibold tracking-tight text-[#1d1d1f]">
                {category.name}
              </h3>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
