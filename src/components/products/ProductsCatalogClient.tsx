'use client';

import Image from 'next/image';
import { useMemo, useState, type ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '@/components/products/ProductCard';
import { content } from '@/content/site';
import type { ProductItem } from '@/data/sample-catalog';
import type { CmsCategory } from '@/lib/cms';
import { scoreProductMatch } from '@/lib/search-index';

interface ProductsCatalogClientProps {
  products: ProductItem[];
  categories: CmsCategory[];
}

type SortOption = 'featured' | 'price-asc' | 'price-desc';
type PriceFilter = 'all' | 'under-1500' | '1500-3000' | 'above-3000';

const PAGE_SIZE = 12;

const PRICE_OPTIONS: Array<{ value: PriceFilter; label: string }> = [
  { value: 'all', label: content.productsPage.allPricesLabel },
  { value: 'under-1500', label: content.productsPage.priceUnder1500Label },
  { value: '1500-3000', label: content.productsPage.price1500To3000Label },
  { value: 'above-3000', label: content.productsPage.priceAbove3000Label },
];

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: 'featured', label: content.productsPage.sortFeatured },
  { value: 'price-asc', label: content.productsPage.sortPriceLow },
  { value: 'price-desc', label: content.productsPage.sortPriceHigh },
];

function matchesPriceRange(price: number | undefined, range: PriceFilter): boolean {
  if (range === 'all') {
    return true;
  }
  if (typeof price !== 'number') {
    return false;
  }
  if (range === 'under-1500') {
    return price < 1500;
  }
  if (range === '1500-3000') {
    return price >= 1500 && price <= 3000;
  }
  return price > 3000;
}

interface FilterAccordionSectionProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

function FilterAccordionSection({
  title,
  defaultOpen = true,
  children,
}: FilterAccordionSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-[#e8e8ed] py-4 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left text-xs font-bold uppercase tracking-wider text-[#1d1d1f]"
      >
        <span>{title}</span>
        <ChevronDown
          className={`h-4 w-4 text-[#6e6e73] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open ? <div className="mt-3">{children}</div> : null}
    </div>
  );
}

interface CatalogInnerProps extends ProductsCatalogClientProps {
  urlCategory: string;
  urlQuery: string;
}

function ProductsCatalogInner({ products, categories, urlCategory, urlQuery }: CatalogInnerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<PriceFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>(urlQuery);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.order - b.order),
    [categories],
  );

  const selectedCategory = useMemo(() => {
    if (urlCategory === 'all') {
      return 'all';
    }
    return sortedCategories.some((cat) => cat.slug === urlCategory) ? urlCategory : 'all';
  }, [sortedCategories, urlCategory]);

  const activeCategoryObj = useMemo(
    () => sortedCategories.find((cat) => cat.slug === selectedCategory) ?? null,
    [selectedCategory, sortedCategories],
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of products) {
      counts.set(item.categorySlug, (counts.get(item.categorySlug) ?? 0) + 1);
    }
    return counts;
  }, [products]);

  const availableSubCategories = useMemo(() => {
    const scoped =
      selectedCategory === 'all'
        ? products
        : products.filter((item) => item.categorySlug === selectedCategory);
    return Array.from(
      new Set(
        scoped
          .map((item) => item.subCategory?.trim())
          .filter((value): value is string => Boolean(value)),
      ),
    ).sort();
  }, [products, selectedCategory]);

  const effectiveSubCategory = availableSubCategories.includes(selectedSubCategory)
    ? selectedSubCategory
    : 'all';

  const availableBrands = useMemo(() => {
    const scoped =
      selectedCategory === 'all'
        ? products
        : products.filter((item) => item.categorySlug === selectedCategory);
    return Array.from(new Set(scoped.map((item) => item.brandName.trim()).filter(Boolean))).sort();
  }, [products, selectedCategory]);

  const effectiveBrand = availableBrands.includes(selectedBrand) ? selectedBrand : 'all';

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = products.filter((item) => {
      if (selectedCategory !== 'all' && item.categorySlug !== selectedCategory) {
        return false;
      }
      if (effectiveSubCategory !== 'all' && item.subCategory !== effectiveSubCategory) {
        return false;
      }
      if (effectiveBrand !== 'all' && item.brandName !== effectiveBrand) {
        return false;
      }
      if (!matchesPriceRange(item.price, priceRange)) {
        return false;
      }
      if (inStockOnly && item.status !== 'available') {
        return false;
      }
      if (!query) {
        return true;
      }
      return scoreProductMatch(item, query) > 0;
    });

    const sorted = [...filtered];
    if (sortBy === 'price-asc') {
      sorted.sort(
        (a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER),
      );
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    } else if (query) {
      sorted.sort((a, b) => scoreProductMatch(b, query) - scoreProductMatch(a, query));
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    return sorted;
  }, [
    effectiveBrand,
    effectiveSubCategory,
    inStockOnly,
    priceRange,
    products,
    searchQuery,
    selectedCategory,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    effectiveSubCategory !== 'all' ||
    effectiveBrand !== 'all' ||
    priceRange !== 'all' ||
    searchQuery.trim().length > 0 ||
    inStockOnly;

  function navigateCategory(nextSlug: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextSlug === 'all') {
      params.delete('category');
    } else {
      params.set('category', nextSlug);
    }
    const queryString = params.toString();
    router.replace(queryString ? `/products?${queryString}` : '/products', { scroll: false });
    setSelectedSubCategory('all');
    setSelectedBrand('all');
    setCurrentPage(1);
    setMobileFiltersOpen(false);
  }

  function clearAllFilters() {
    setSelectedSubCategory('all');
    setSelectedBrand('all');
    setPriceRange('all');
    setSearchQuery('');
    setInStockOnly(false);
    setSortBy('featured');
    setCurrentPage(1);
    setMobileFiltersOpen(false);
    router.replace('/products', { scroll: false });
  }

  const bannerEyebrow = activeCategoryObj
    ? content.productsPage.categoriesFilterTitle
    : content.productsPage.eyebrow;
  const bannerTitle = activeCategoryObj ? activeCategoryObj.name : content.productsPage.title;
  const bannerSubtitle = activeCategoryObj
    ? activeCategoryObj.description
    : content.productsPage.subtitle;
  const bannerImage = activeCategoryObj?.image ?? sortedCategories[0]?.image ?? '';
  const bannerAlt = activeCategoryObj?.imageAlt ?? bannerTitle;

  const allCategoryLabel = `${content.productsPage.allCategoriesLabel} (${products.length})`;
  const resultsText = `${content.productsPage.resultsCountPrefix} ${filteredProducts.length} ${content.productsPage.resultsCountMiddle} ${products.length} ${content.productsPage.resultsCountSuffix}`;
  const pageText = `${content.productsPage.pageIndicatorPrefix} ${safePage} ${content.productsPage.pageIndicatorSeparator} ${totalPages}`;

  const sidebarContent = (
    <div className="rounded-2xl border border-[#e5e7eb] bg-[#fbfbfd] p-5">
      <div className="flex items-center justify-between border-b border-[#e8e8ed] pb-3.5">
        <h2 className="text-sm font-bold text-[#1d1d1f]">{content.productsPage.filterByHeading}</h2>
        {hasActiveFilters ? (
          <button
            type="button"
            onClick={clearAllFilters}
            className="rounded-full bg-[#1d1d1f] px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#333336]"
          >
            {content.productsPage.clearFiltersLabel}
          </button>
        ) : null}
      </div>

      <div className="border-b border-[#e8e8ed] py-4">
        <label
          htmlFor="catalog-sidebar-search"
          className="block text-xs font-bold uppercase tracking-wider text-[#1d1d1f]"
        >
          {content.productsPage.searchLabel}
        </label>
        <div className="relative mt-2.5">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73]"
            aria-hidden="true"
          />
          <input
            id="catalog-sidebar-search"
            type="search"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setCurrentPage(1);
            }}
            placeholder={content.productsPage.searchPlaceholder}
            className="h-10 w-full rounded-xl border border-[#d2d2d7] bg-white pl-9 pr-3 text-xs text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#c9a227] focus:outline-none"
          />
        </div>
      </div>

      <FilterAccordionSection title={content.productsPage.categoriesFilterTitle}>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => navigateCategory('all')}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#1d1d1f] font-semibold text-white'
                : 'text-[#4b5563] hover:bg-[#f0f1f4] hover:text-[#1d1d1f]'
            }`}
          >
            <span>{allCategoryLabel}</span>
          </button>
          {sortedCategories.map((cat) => {
            const count = categoryCounts.get(cat.slug) ?? 0;
            const isSelected = selectedCategory === cat.slug;
            const catCountLabel = `${count}`;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => navigateCategory(cat.slug)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                  isSelected
                    ? 'bg-[#1d1d1f] font-semibold text-white'
                    : 'text-[#4b5563] hover:bg-[#f0f1f4] hover:text-[#1d1d1f]'
                }`}
              >
                <span className="truncate">{cat.name}</span>
                <span
                  className={`shrink-0 text-[11px] ${isSelected ? 'text-[#f5c518]' : 'text-[#6e6e73]'}`}
                >
                  {catCountLabel}
                </span>
              </button>
            );
          })}
        </div>
      </FilterAccordionSection>

      {availableSubCategories.length > 0 ? (
        <FilterAccordionSection title={content.productsPage.subCategoryHeading}>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                setSelectedSubCategory('all');
                setCurrentPage(1);
              }}
              className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                effectiveSubCategory === 'all'
                  ? 'bg-[#f5c518]/25 font-semibold text-[#1d1d1f]'
                  : 'text-[#4b5563] hover:bg-[#f0f1f4]'
              }`}
            >
              {content.productsPage.allSubCategoriesLabel}
            </button>
            {availableSubCategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => {
                  setSelectedSubCategory(sub);
                  setCurrentPage(1);
                }}
                className={`block w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                  effectiveSubCategory === sub
                    ? 'bg-[#f5c518]/25 font-semibold text-[#1d1d1f]'
                    : 'text-[#4b5563] hover:bg-[#f0f1f4]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </FilterAccordionSection>
      ) : null}

      {availableBrands.length > 1 ? (
        <FilterAccordionSection title={content.productsPage.brandsFilterTitle} defaultOpen={false}>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                setSelectedBrand('all');
                setCurrentPage(1);
              }}
              className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                effectiveBrand === 'all'
                  ? 'bg-[#f5c518]/25 font-semibold text-[#1d1d1f]'
                  : 'text-[#4b5563] hover:bg-[#f0f1f4]'
              }`}
            >
              {content.productsPage.allBrandsLabel}
            </button>
            {availableBrands.map((brand) => (
              <button
                key={brand}
                type="button"
                onClick={() => {
                  setSelectedBrand(brand);
                  setCurrentPage(1);
                }}
                className={`block w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                  effectiveBrand === brand
                    ? 'bg-[#f5c518]/25 font-semibold text-[#1d1d1f]'
                    : 'text-[#4b5563] hover:bg-[#f0f1f4]'
                }`}
              >
                {brand}
              </button>
            ))}
          </div>
        </FilterAccordionSection>
      ) : null}

      <FilterAccordionSection title={content.productsPage.priceFilterTitle}>
        <div className="space-y-1.5">
          {PRICE_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs text-[#1d1d1f] hover:bg-[#f0f1f4]"
            >
              <input
                type="radio"
                name="catalog-price-range"
                checked={priceRange === option.value}
                onChange={() => {
                  setPriceRange(option.value);
                  setCurrentPage(1);
                }}
                className="h-3.5 w-3.5 accent-[#1d1d1f]"
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </FilterAccordionSection>

      <FilterAccordionSection title={content.productsPage.availabilityFilterTitle}>
        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#1d1d1f] hover:bg-[#f0f1f4]">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(event) => {
              setInStockOnly(event.target.checked);
              setCurrentPage(1);
            }}
            className="h-4 w-4 rounded border-[#d2d2d7] accent-[#15803d]"
          />
          <span>{content.productsPage.inStockOnlyLabel}</span>
        </label>
      </FilterAccordionSection>
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="overflow-hidden rounded-3xl border border-[#ece6d8] bg-[#faf6ee]">
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
          <div className="p-6 sm:p-8 md:col-span-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9a7b16]">
              {bannerEyebrow}
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#1d1d1f] sm:text-4xl">
              {bannerTitle}
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#4b5563] sm:text-base">
              {bannerSubtitle}
            </p>
          </div>
          {bannerImage ? (
            <div className="relative hidden h-full min-h-[190px] overflow-hidden md:col-span-4 md:block">
              <Image
                src={bannerImage}
                alt={bannerAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 420px"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#faf6ee] via-[#faf6ee]/20 to-transparent" />
            </div>
          ) : null}
        </div>
      </div>

      {/* Highlighted Category Quick-Switch Strip (visible on desktop & mobile) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9a7b16]">
            {content.productsPage.highlightStripHeading}
          </p>
          {selectedCategory !== 'all' ? (
            <button
              type="button"
              onClick={() => navigateCategory('all')}
              className="text-xs font-semibold text-[#1d1d1f] underline underline-offset-4 hover:text-[#9a7b16]"
            >
              {content.productsPage.allCategoriesLabel}
            </button>
          ) : null}
        </div>
        <div className="flex gap-2.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {sortedCategories.map((cat) => {
            const isSelected = selectedCategory === cat.slug;
            const count = categoryCounts.get(cat.slug) ?? 0;
            const countText = `(${count})`;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => navigateCategory(cat.slug)}
                className={`group flex shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 text-left text-xs transition-all ${
                  isSelected
                    ? 'border-[#1d1d1f] bg-[#1d1d1f] font-semibold text-white shadow-sm'
                    : 'border-[#e5e2dc] bg-white text-[#1d1d1f] shadow-xs hover:-translate-y-0.5 hover:border-[#c9a227] hover:bg-[#faf9f6]'
                }`}
              >
                <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-lg border border-[#eceae4] bg-[#f8f7f4]">
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="28px"
                    className="object-cover"
                  />
                </div>
                <span className="whitespace-nowrap">{cat.name}</span>
                <span className={`text-[11px] ${isSelected ? 'text-[#f5c518]' : 'text-[#6e6e73]'}`}>
                  {countText}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">{sidebarContent}</aside>

        <div className="space-y-6 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e5e7eb] bg-white px-4 py-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#d2d2d7] bg-[#f8f9fa] px-3 text-xs font-semibold text-[#1d1d1f] transition-colors hover:bg-[#f0f1f4] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{content.productsPage.mobileFiltersBtn}</span>
              </button>
              <p className="text-xs font-medium text-[#6e6e73] sm:text-sm">{resultsText}</p>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="catalog-sort"
                className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]"
              >
                {content.productsPage.sortLabel}
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(event) => {
                  setSortBy(event.target.value as SortOption);
                  setCurrentPage(1);
                }}
                className="h-9 rounded-xl border border-[#d2d2d7] bg-white px-3 text-xs font-medium text-[#1d1d1f] focus:border-[#c9a227] focus:outline-none sm:text-sm"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {paginatedProducts.length === 0 ? (
            <div className="rounded-3xl border border-[#e8e8ed] bg-[#fbfbfd] px-6 py-16 text-center">
              <h3 className="text-lg font-semibold text-[#1d1d1f]">
                {content.productsPage.emptyTitle}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#6e6e73]">
                {content.productsPage.emptyDescription}
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-[#1d1d1f] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#333336]"
              >
                {content.productsPage.clearFiltersLabel}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {paginatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-[#e8e8ed] pt-6">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#d2d2d7] bg-white px-5 text-sm font-medium text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {content.productsPage.previousPageLabel}
              </button>
              <span className="text-sm font-medium text-[#6e6e73]">{pageText}</span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#d2d2d7] bg-white px-5 text-sm font-medium text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {content.productsPage.nextPageLabel}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {mobileFiltersOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={content.productsPage.filterByHeading}
          className="fixed inset-0 z-50 flex justify-start bg-black/50 backdrop-blur-xs lg:hidden"
        >
          <div className="flex h-full w-full max-w-sm flex-col overflow-y-auto bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#e8e8ed] pb-3">
              <span className="text-base font-bold text-[#1d1d1f]">
                {content.productsPage.filterByHeading}
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label={content.nav.menuCloseLabel}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d2d2d7] text-[#1d1d1f] hover:bg-[#f5f5f7]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {sidebarContent}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ProductsCatalogClient({ products, categories }: ProductsCatalogClientProps) {
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get('category') || 'all';
  const urlQuery = searchParams.get('q') || '';

  return (
    <ProductsCatalogInner
      key={urlQuery}
      products={products}
      categories={categories}
      urlCategory={urlCategory}
      urlQuery={urlQuery}
    />
  );
}
