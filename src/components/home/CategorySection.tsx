'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { content } from '@/content/site';
import type { CmsCategory } from '@/lib/cms';

interface CategorySectionProps {
  categories?: CmsCategory[];
}

export function CategorySection({ categories = [...content.categories] }: CategorySectionProps) {
  const [departmentsOpen, setDepartmentsOpen] = useState(false);
  const sortedCategories = [...categories].sort((a, b) => a.order - b.order);

  return (
    <section id="rooms" className="bg-[#f7f4ec] py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-serif text-3xl font-medium tracking-tight text-[#1e1b16] sm:text-4xl">
            {content.home.roomsHeading}
          </h2>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setDepartmentsOpen((prev) => !prev)}
              aria-expanded={departmentsOpen}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#a44a1d] transition-colors hover:text-[#1e1b16]"
            >
              <span>{content.home.roomsBrowseAllLabel}</span>
              {departmentsOpen ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* 4 Tall Portrait Room Cards */}
        <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {content.home.rooms.map((room) => (
            <Link key={room.title} href={room.href} className="group block">
              <div
                className={`relative aspect-[3/3.45] w-full overflow-hidden rounded-2xl ${room.tintBg} shadow-xs transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-md`}
              >
                <Image
                  src={room.image}
                  alt={room.imageAlt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <h3 className="mt-3.5 text-sm font-semibold text-[#1e1b16] group-hover:text-[#a44a1d]">
                {room.title}
              </h3>
              <p className="mt-0.5 text-xs text-[#6b655b]">{room.subtitle}</p>
            </Link>
          ))}
        </div>

        {/* Optional Expandable Directory for All 35 Departments */}
        {departmentsOpen ? (
          <div className="mt-10 rounded-2xl border border-[#eae5d9] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#f1ecdf] pb-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a44a1d]">
                {content.home.categoriesTitle}
              </p>
              <Link
                href="/products"
                className="text-xs font-semibold text-[#1e1b16] hover:text-[#a44a1d]"
              >
                {content.home.categoriesViewAll}
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7">
              {sortedCategories.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/products?category=${cat.slug}`}
                  className="truncate rounded-xl border border-[#eae5d9] bg-[#f7f4ec]/60 px-3 py-2 text-xs font-medium text-[#1e1b16] transition-colors hover:border-[#a44a1d] hover:bg-white hover:text-[#a44a1d]"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
