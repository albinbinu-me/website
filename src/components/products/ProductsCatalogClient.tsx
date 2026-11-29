'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { ProductCard } from '@/components/products/ProductCard';
import { content } from '@/content/site';
import type { ProductItem } from '@/data/sample-catalog';
import type { CmsCategory } from '@/lib/cms';

interface ProductsCatalogClientProps {
  products: ProductItem[];
  categories: CmsCategory[];
}

const PAGE_SIZE = 12;

export function ProductsCatalogClient({ products, categories }: ProductsCatalogClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialCategory = searchParams.get('category') ?? '';
  const initialSubCategory = searchParams.get('sub') ?? '';
  const initialQuery = searchParams.get('q') ?? '';
  const initialPage = Math.max(1, Number(searchParams.get('page')) || 1);

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedSubCategory, setSelectedSubCategory] = useState(initialSubCategory);
  const [query, setQuery] = useState(initialQuery);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');
  const [page, setPage] = useState(initialPage);

  function syncUrl(nextCat: string, nextSub: string, nextQ: string, nextPage: number) {
    const params = new URLSearchParams();
    if (nextCat) {
      params.set('category', nextCat);
    }
    if (nextSub) {
      params.set('sub', nextSub);
    }
    if (nextQ.trim()) {
      params.set('q', nextQ.trim());
    }
    if (nextPage > 1) {
      params.set('page', String(nextPage));
    }
    const qs = params.toString();
    router.replace(qs ? `/products?${qs}` : '/products', { scroll: false });
  }

  const availableSubCategories = useMemo(() => {
    if (!selectedCategory) {
      return [];
    }
    const set = new Set<string>();
    for (const item of products) {
      if (item.categorySlug === selectedCategory && item.subCategory) {
        set.add(item.subCategory);
      }
    }
    return Array.from(set);
  }, [products, selectedCategory]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((item) => {
      if (selectedCategory && item.categorySlug !== selectedCategory) {
        return false;
      }
      if (selectedSubCategory && item.subCategory !== selectedSubCategory) {
        return false;
      }
      if (inStockOnly && item.status !== 'available') {
        return false;
      }
      if (q) {
        const hay = [
          item.name,
          item.categoryName,
          item.subCategory ?? '',
          item.brandName,
          item.shortDescription,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort(
        (a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER),
      );
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    }
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, selectedCategory, selectedSubCategory, inStockOnly, query, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const countText = `${content.productsPage.resultsCountPrefix} ${paginatedProducts.length} ${content.productsPage.resultsCountMiddle} ${filteredProducts.length} ${content.productsPage.resultsCountSuffix}`;
  const pageText = `${content.productsPage.pageIndicatorPrefix} ${safePage} ${content.productsPage.pageIndicatorSeparator} ${totalPages}`;

  function handleSelectCategory(slug: string) {
    setSelectedCategory(slug);
    setSelectedSubCategory('');
    setPage(1);
    syncUrl(slug, '', query, 1);
  }

  function handleSelectSubCategory(sub: string) {
    setSelectedSubCategory(sub);
    setPage(1);
    syncUrl(selectedCategory, sub, query, 1);
  }

  function handleResetFilters() {
    setSelectedCategory('');
    setSelectedSubCategory('');
    setQuery('');
    setInStockOnly(false);
    setSortBy('featured');
    setPage(1);
    router.replace('/products', { scroll: false });
  }

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-[#e8e8ed] bg-[#f5f5f7] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                const next = e.target.value;
                setQuery(next);
                setPage(1);
                syncUrl(selectedCategory, selectedSubCategory, next, 1);
              }}
              placeholder={content.productsPage.searchPlaceholder}
              aria-label={content.productsPage.searchLabel}
              className="h-11 w-full rounded-full border border-[#d2d2d7] bg-white pl-10 pr-4 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#1d1d1f] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#d2d2d7] bg-white px-4 py-2 text-xs font-semibold text-[#1d1d1f]">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setInStockOnly(e.target.checked);
                  setPage(1);
                }}
                className="h-3.5 w-3.5 rounded border-[#d2d2d7]"
              />
              <span>{content.productsPage.inStockOnlyLabel}</span>
            </label>

            <div className="inline-flex items-center gap-2 rounded-full border border-[#d2d2d7] bg-white px-4 py-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#6e6e73]" aria-hidden="true" />
              <select
                value={sortBy}
                aria-label={content.productsPage.sortLabel}
                onChange={(e) =>
                  setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc')
                }
                className="bg-transparent text-xs font-semibold text-[#1d1d1f] focus:outline-none"
              >
                <option value="featured">{content.productsPage.sortFeatured}</option>
                <option value="price_asc">{content.productsPage.sortPriceLow}</option>
                <option value="price_desc">{content.productsPage.sortPriceHigh}</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSelectCategory('')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategory === ''
                ? 'bg-[#1d1d1f] text-white'
                : 'border border-[#d2d2d7] bg-white text-[#1d1d1f] hover:bg-[#e8e8ed]'
            }`}
          >
            {content.productsPage.allCategoriesLabel}
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => handleSelectCategory(cat.slug)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#1d1d1f] text-white'
                    : 'border border-[#d2d2d7] bg-white text-[#1d1d1f] hover:bg-[#e8e8ed]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {availableSubCategories.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#e2e2e7] pt-4">
            <span className="mr-1 text-xs font-semibold text-[#6e6e73]">
              {content.productsPage.subCategoryHeading}
            </span>
            <button
              type="button"
              onClick={() => handleSelectSubCategory('')}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                selectedSubCategory === ''
                  ? 'bg-[#9a7b16] text-white'
                  : 'border border-[#d2d2d7] bg-white text-[#1d1d1f] hover:bg-[#e8e8ed]'
              }`}
            >
              {content.productsPage.allSubCategoriesLabel}
            </button>
            {availableSubCategories.map((sub) => {
              const active = selectedSubCategory === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => handleSelectSubCategory(sub)}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#9a7b16] text-white'
                      : 'border border-[#d2d2d7] bg-white text-[#1d1d1f] hover:bg-[#e8e8ed]'
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium text-[#6e6e73]">{countText}</p>
        {selectedCategory || selectedSubCategory || query || inStockOnly ? (
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-xs font-semibold text-[#1d1d1f] underline hover:text-[#9a7b16]"
          >
            {content.productsPage.clearFiltersLabel}
          </button>
        ) : null}
      </div>

      {paginatedProducts.length === 0 ? (
        <div className="rounded-3xl border border-[#e8e8ed] bg-[#f5f5f7] px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-[#1d1d1f]">
            {content.productsPage.emptyTitle}
          </h2>
          <p className="mt-2 text-sm text-[#6e6e73]">{content.productsPage.emptyDescription}</p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-5 inline-flex h-10 items-center rounded-full bg-[#1d1d1f] px-5 text-xs font-semibold text-white"
          >
            {content.productsPage.clearFiltersLabel}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {paginatedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-4 pt-4">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              const next = Math.max(1, safePage - 1);
              setPage(next);
              syncUrl(selectedCategory, selectedSubCategory, query, next);
            }}
            className="h-10 rounded-full border border-[#d2d2d7] bg-white px-5 text-xs font-semibold text-[#1d1d1f] disabled:opacity-40"
          >
            {content.productsPage.previousPageLabel}
          </button>
          <span className="text-xs font-medium text-[#6e6e73]">{pageText}</span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              const next = Math.min(totalPages, safePage + 1);
              setPage(next);
              syncUrl(selectedCategory, selectedSubCategory, query, next);
            }}
            className="h-10 rounded-full border border-[#d2d2d7] bg-white px-5 text-xs font-semibold text-[#1d1d1f] disabled:opacity-40"
          >
            {content.productsPage.nextPageLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}
