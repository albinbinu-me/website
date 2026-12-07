'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductCard } from '@/components/products/ProductCard';
import { content } from '@/content/site';
import { sampleProducts, type ProductItem } from '@/data/sample-catalog';

interface FeaturedProductsSectionProps {
  products?: ProductItem[];
}

export function FeaturedProductsSection({ products }: FeaturedProductsSectionProps) {
  const [selectedTab, setSelectedTab] = useState<string>('all');
  const shelfRef = useRef<HTMLDivElement>(null);
  const allProducts = products && products.length > 0 ? products : sampleProducts;

  const filtered = allProducts.filter((item) => {
    if (selectedTab === 'value') {
      return typeof item.price === 'number' && item.price <= 2000;
    }
    if (selectedTab === 'flooring_panels') {
      return ['flooring', 'wall-paneling', 'partitions', 'wallpaper'].includes(item.categorySlug);
    }
    if (selectedTab === 'grass_turf_tech') {
      return ['grass', 'drain-cell', 'grass-paver', 'geo-textile'].includes(item.categorySlug);
    }
    if (selectedTab === 'mirrors_wall_art') {
      return ['mirrors', 'clocks', 'metal-decor', 'islamic-decor', 'paintings'].includes(
        item.categorySlug,
      );
    }
    if (selectedTab === 'buddha_fountains') {
      return ['buddha', 'fountains'].includes(item.categorySlug);
    }
    if (selectedTab === 'lamps_tabletop') {
      return ['lamps', 'table-top', 'wood-craft'].includes(item.categorySlug);
    }
    if (selectedTab === 'plants_outdoor') {
      return [
        'plants',
        'vertical-wall-plants',
        'garden-fence',
        'artificial-bushes',
        'bonsai-cactus',
        'outdoor-furniture',
        'invisible-grill',
        'pots',
        'pot-stands',
        'stone-pebbles',
      ].includes(item.categorySlug);
    }
    if (selectedTab === 'gifts_fragrance') {
      return ['gifts', 'curios', 'room-fragrance', 'key-holders', 'door-mats', 'vases'].includes(
        item.categorySlug,
      );
    }
    return item.featured;
  });

  const displayProducts =
    selectedTab === 'all'
      ? (() => {
          const spotlightCategories = new Set([
            'flooring',
            'wall-paneling',
            'partitions',
            'outdoor-furniture',
            'gifts',
            'room-fragrance',
            'garden-fence',
          ]);
          const seenSpotlights = new Set<string>();
          const newHighlights = allProducts.filter((item) => {
            if (
              !spotlightCategories.has(item.categorySlug) ||
              seenSpotlights.has(item.categorySlug)
            ) {
              return false;
            }
            seenSpotlights.add(item.categorySlug);
            return true;
          });
          const featuredItems = filtered.slice(0, 6);
          const merged = [...featuredItems, ...newHighlights];
          return (merged.length > 0 ? merged : allProducts).slice(0, 12);
        })()
      : (filtered.length > 0 ? filtered : allProducts).slice(0, 12);

  function scrollShelf(direction: -1 | 1) {
    if (!shelfRef.current) {
      return;
    }
    shelfRef.current.scrollBy({
      left: direction * 520,
      behavior: 'smooth',
    });
  }

  return (
    <section className="border-t border-[#e8e8ed] bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
              {content.home.featuredEyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#1d1d1f] sm:text-3xl">
              {content.home.featuredTitle}
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs text-[#6e6e73] sm:text-sm">
              {content.home.featuredSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-1.5 sm:flex">
              <button
                type="button"
                onClick={() => scrollShelf(-1)}
                aria-label={content.home.scrollPrevLabel}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] hover:bg-[#f5f5f7]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollShelf(1)}
                aria-label={content.home.scrollNextLabel}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] hover:bg-[#f5f5f7]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <Link
              href="/products"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#1d1d1f] transition-colors hover:text-[#9a7b16] sm:text-sm"
            >
              <span>{content.home.featuredViewAll}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Oxygen-style Underlined Tab Navigation */}
        <div className="mt-6 flex gap-6 overflow-x-auto border-b border-[#e5e7eb] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {content.home.selectionTabs.map((tab) => {
            const active = selectedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedTab(tab.id)}
                className={`relative shrink-0 whitespace-nowrap pb-3 text-xs font-semibold transition-colors sm:text-sm ${
                  active ? 'text-[#1d1d1f]' : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                <span>{tab.label}</span>
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#c9a227]"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Horizontal Scrollable Product Shelf */}
        <div
          ref={shelfRef}
          className="mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {displayProducts.map((product) => (
            <div
              key={product.id}
              className="w-[78%] shrink-0 snap-start sm:w-[46%] md:w-[31%] lg:w-[23.8%]"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
