'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '@/components/products/ProductCard';
import { content } from '@/content/site';
import type { ProductItem } from '@/data/sample-catalog';
import type { CmsCategory } from '@/lib/cms';
import { scoreProductMatch } from '@/lib/search-index';
import { trackCustomerEvent } from '@/lib/track-activity';

interface ProductsCatalogClientProps {
  products: ProductItem[];
  categories: CmsCategory[];
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'savings-desc';
type PriceFilter = 'all' | 'under-2000' | '2000-5000' | 'above-5000' | 'enquire';

const PAGE_SIZE = 12;
const COMPACT_CATEGORY_LIMIT = 10;

const PRICE_OPTIONS: Array<{ value: PriceFilter; label: string }> = [
  { value: 'all', label: content.productsPage.allPricesLabel },
  { value: 'under-2000', label: 'Under ₹2,000' },
  { value: '2000-5000', label: '₹2,000 – ₹5,000' },
  { value: 'above-5000', label: 'Above ₹5,000' },
  { value: 'enquire', label: 'Enquire for price' },
];

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: 'featured', label: content.productsPage.sortFeatured },
  { value: 'price-asc', label: content.productsPage.sortPriceLow },
  { value: 'price-desc', label: content.productsPage.sortPriceHigh },
  { value: 'savings-desc', label: 'Biggest Savings' },
];

const ON_OFFER_LABEL = 'On offer';
const ALL_PRODUCTS_TITLE = 'All products';
const SHOW_ALL_DEPTS_LABEL = 'View all 35 departments';
const SHOW_FEWER_DEPTS_LABEL = 'Show fewer departments';
const ALL_PRODUCTS_CRUMB = 'Products';
const PAGE_GAP_ELLIPSIS = '...';

function matchesPriceRange(price: number | undefined, range: PriceFilter): boolean {
  if (range === 'all') {
    return true;
  }
  if (range === 'enquire') {
    return typeof price !== 'number';
  }
  if (typeof price !== 'number') {
    return false;
  }
  if (range === 'under-2000') {
    return price < 2000;
  }
  if (range === '2000-5000') {
    return price >= 2000 && price <= 5000;
  }
  return price > 5000;
}

function getDiscountPercent(item: ProductItem): number {
  if (typeof item.price === 'number' && typeof item.mrp === 'number' && item.mrp > item.price) {
    return Math.round(((item.mrp - item.price) / item.mrp) * 100);
  }
  return 0;
}

function buildPaginationSlots(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const slots: Array<number | 'ellipsis'> = [1];
  if (current > 3) {
    slots.push('ellipsis');
  }
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p += 1) {
    slots.push(p);
  }
  if (current < total - 2) {
    slots.push('ellipsis');
  }
  slots.push(total);
  return slots;
}

interface FilterSectionProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

function FilterAccordionSection({ title, defaultOpen = true, children }: FilterSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-[#eae5d9] py-4 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left text-xs font-semibold uppercase tracking-[0.14em] text-[#1e1b16]"
      >
        <span>{title}</span>
        <ChevronDown
          className={`h-4 w-4 text-[#6b655b] transition-transform ${open ? 'rotate-180' : ''}`}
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
  const [onOfferOnly, setOnOfferOnly] = useState<boolean>(false);
  const [showAllSidebarCategories, setShowAllSidebarCategories] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);
  const lastTrackedQueryRef = useRef<string>('');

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

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      return;
    }
    const key = `${trimmed.toLowerCase()}::${selectedCategory}`;
    if (lastTrackedQueryRef.current === key) {
      return;
    }
    const timer = window.setTimeout(() => {
      lastTrackedQueryRef.current = key;
      trackCustomerEvent({
        eventType: 'search',
        searchQuery: trimmed,
        categorySlug: selectedCategory !== 'all' ? selectedCategory : undefined,
      });
    }, 750);
    return () => window.clearTimeout(timer);
  }, [searchQuery, selectedCategory]);

  const activeCategoryObj = useMemo(
    () => sortedCategories.find((cat) => cat.slug === selectedCategory) ?? null,
    [selectedCategory, sortedCategories],
  );

  const selectedIndex = useMemo(
    () => sortedCategories.findIndex((cat) => cat.slug === selectedCategory),
    [selectedCategory, sortedCategories],
  );

  const visibleSidebarCategories = useMemo(() => {
    if (showAllSidebarCategories || selectedIndex >= COMPACT_CATEGORY_LIMIT) {
      return sortedCategories;
    }
    return sortedCategories.slice(0, COMPACT_CATEGORY_LIMIT);
  }, [selectedIndex, showAllSidebarCategories, sortedCategories]);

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
      if (onOfferOnly && getDiscountPercent(item) <= 0) {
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
    } else if (sortBy === 'savings-desc') {
      sorted.sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a));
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
    onOfferOnly,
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
  const pageSlots = buildPaginationSlots(safePage, totalPages);

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    effectiveSubCategory !== 'all' ||
    effectiveBrand !== 'all' ||
    priceRange !== 'all' ||
    searchQuery.trim().length > 0 ||
    inStockOnly ||
    onOfferOnly;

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
    setOnOfferOnly(false);
    setSortBy('featured');
    setCurrentPage(1);
    setMobileFiltersOpen(false);
    router.replace('/products', { scroll: false });
  }

  const pageTitle = activeCategoryObj ? activeCategoryObj.name : ALL_PRODUCTS_TITLE;
  const pageSubtitle = activeCategoryObj
    ? activeCategoryObj.description
    : content.productsPage.subtitle;
  const allCategoryLabel = `${content.productsPage.allCategoriesLabel} (${products.length})`;
  const resultsText = `${content.productsPage.resultsCountPrefix} ${filteredProducts.length} ${content.productsPage.resultsCountMiddle} ${products.length} ${content.productsPage.resultsCountSuffix}`;

  const sidebarContent = (
    <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
      <div className="flex items-center justify-between border-b border-[#eae5d9] pb-3.5">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1e1b16]">
          {content.productsPage.filterByHeading}
        </h2>
        {hasActiveFilters ? (
          <button
            type="button"
            onClick={clearAllFilters}
            className="rounded-full bg-[#1e1b16] px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#a44a1d]"
          >
            {content.productsPage.clearFiltersLabel}
          </button>
        ) : null}
      </div>

      <div className="border-b border-[#eae5d9] py-4">
        <label
          htmlFor="catalog-sidebar-search"
          className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1e1b16]"
        >
          {content.productsPage.searchLabel}
        </label>
        <div className="relative mt-2.5">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b655b]"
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
            className="h-10 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] pl-9 pr-3 text-xs text-[#1e1b16] placeholder:text-[#6b655b]/75 focus:border-[#a44a1d] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <FilterAccordionSection title={content.productsPage.categoriesFilterTitle}>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => navigateCategory('all')}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#1e1b16] font-semibold text-white'
                : 'text-[#6b655b] hover:bg-[#f1ecdf] hover:text-[#1e1b16]'
            }`}
          >
            <span>{allCategoryLabel}</span>
          </button>
          {visibleSidebarCategories.map((cat) => {
            const count = categoryCounts.get(cat.slug) ?? 0;
            const isSelected = selectedCategory === cat.slug;
            const catCountLabel = `${count}`;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => navigateCategory(cat.slug)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                  isSelected
                    ? 'bg-[#1e1b16] font-semibold text-white'
                    : 'text-[#6b655b] hover:bg-[#f1ecdf] hover:text-[#1e1b16]'
                }`}
              >
                <span className="truncate">{cat.name}</span>
                <span
                  className={`shrink-0 text-[11px] tabular-nums ${
                    isSelected ? 'text-[#f1ecdf]' : 'text-[#6b655b]'
                  }`}
                >
                  {catCountLabel}
                </span>
              </button>
            );
          })}
          {sortedCategories.length > COMPACT_CATEGORY_LIMIT &&
          selectedIndex < COMPACT_CATEGORY_LIMIT ? (
            <button
              type="button"
              onClick={() => setShowAllSidebarCategories((prev) => !prev)}
              className="mt-2 inline-block px-2.5 text-xs font-semibold text-[#a44a1d] hover:underline"
            >
              {showAllSidebarCategories ? SHOW_FEWER_DEPTS_LABEL : SHOW_ALL_DEPTS_LABEL}
            </button>
          ) : null}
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
                  ? 'bg-[#efe9db] font-semibold text-[#1e1b16]'
                  : 'text-[#6b655b] hover:bg-[#f7f4ec]'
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
                    ? 'bg-[#efe9db] font-semibold text-[#1e1b16]'
                    : 'text-[#6b655b] hover:bg-[#f7f4ec]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </FilterAccordionSection>
      ) : null}

      <FilterAccordionSection title={content.productsPage.availabilityFilterTitle}>
        <div className="space-y-2">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 text-xs font-medium text-[#1e1b16] hover:bg-[#f7f4ec]">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(event) => {
                setInStockOnly(event.target.checked);
                setCurrentPage(1);
              }}
              className="h-4 w-4 rounded border-[#d6cfc1] accent-[#a44a1d]"
            />
            <span>{content.productsPage.inStockOnlyLabel}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 text-xs font-medium text-[#1e1b16] hover:bg-[#f7f4ec]">
            <input
              type="checkbox"
              checked={onOfferOnly}
              onChange={(event) => {
                setOnOfferOnly(event.target.checked);
                setCurrentPage(1);
              }}
              className="h-4 w-4 rounded border-[#d6cfc1] accent-[#a44a1d]"
            />
            <span>{ON_OFFER_LABEL}</span>
          </label>
        </div>
      </FilterAccordionSection>

      <FilterAccordionSection title={content.productsPage.priceFilterTitle}>
        <div className="space-y-1">
          {PRICE_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 text-xs text-[#1e1b16] hover:bg-[#f7f4ec]"
            >
              <input
                type="radio"
                name="catalog-price-range"
                checked={priceRange === option.value}
                onChange={() => {
                  setPriceRange(option.value);
                  setCurrentPage(1);
                }}
                className="h-3.5 w-3.5 accent-[#a44a1d]"
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </FilterAccordionSection>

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
                  ? 'bg-[#efe9db] font-semibold text-[#1e1b16]'
                  : 'text-[#6b655b] hover:bg-[#f7f4ec]'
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
                    ? 'bg-[#efe9db] font-semibold text-[#1e1b16]'
                    : 'text-[#6b655b] hover:bg-[#f7f4ec]'
                }`}
              >
                {brand}
              </button>
            ))}
          </div>
        </FilterAccordionSection>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Page 4 Editorial Breadcrumb + Header */}
      <div className="border-b border-[#eae5d9] pb-6">
        <nav
          aria-label={ALL_PRODUCTS_CRUMB}
          className="flex flex-wrap items-center gap-2 text-xs text-[#6b655b]"
        >
          <Link href="/" className="hover:text-[#a44a1d]">
            {content.productDetail.breadcrumbsHome}
          </Link>
          <span>{content.productDetail.breadcrumbSeparator}</span>
          {activeCategoryObj ? (
            <>
              <button
                type="button"
                onClick={() => navigateCategory('all')}
                className="hover:text-[#a44a1d]"
              >
                {ALL_PRODUCTS_CRUMB}
              </button>
              <span>{content.productDetail.breadcrumbSeparator}</span>
              <span className="font-semibold text-[#a44a1d]">{activeCategoryObj.name}</span>
            </>
          ) : (
            <span className="font-semibold text-[#a44a1d]">{ALL_PRODUCTS_CRUMB}</span>
          )}
        </nav>

        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#1e1b16] sm:text-4xl">
              {pageTitle}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6b655b]">{pageSubtitle}</p>
          </div>
          <p className="shrink-0 text-xs font-medium text-[#6b655b]">{resultsText}</p>
        </div>

        {/* All 35 Departments Quick-Switch Pill Strip */}
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {sortedCategories.map((cat) => {
            const isSelected = selectedCategory === cat.slug;
            const count = categoryCounts.get(cat.slug) ?? 0;
            const countText = `(${count})`;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => navigateCategory(cat.slug)}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  isSelected
                    ? 'border-[#1e1b16] bg-[#1e1b16] font-semibold text-white'
                    : 'border-[#eae5d9] bg-white text-[#1e1b16] hover:border-[#a44a1d]/60 hover:bg-[#f1ecdf]'
                }`}
              >
                <div className="relative h-5 w-5 shrink-0 overflow-hidden rounded-full bg-[#f1ecdf]">
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="20px"
                    className="object-cover"
                  />
                </div>
                <span className="whitespace-nowrap">{cat.name}</span>
                <span className={`text-[11px] ${isSelected ? 'text-[#f1ecdf]' : 'text-[#6b655b]'}`}>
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#eae5d9] bg-white px-4 py-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-xs font-semibold text-[#1e1b16] transition-colors hover:bg-[#efe9db] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{content.productsPage.mobileFiltersBtn}</span>
              </button>
              <span className="text-xs font-medium text-[#6b655b] sm:text-sm">{resultsText}</span>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="catalog-sort"
                className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6b655b]"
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
                className="h-9 rounded-full border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-xs font-medium text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none sm:text-sm"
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
            <div className="rounded-3xl border border-[#eae5d9] bg-white px-6 py-16 text-center">
              <h3 className="font-serif text-xl font-semibold text-[#1e1b16]">
                {content.productsPage.emptyTitle}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#6b655b]">
                {content.productsPage.emptyDescription}
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-[#1e1b16] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#a44a1d]"
              >
                {content.productsPage.clearFiltersLabel}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {paginatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} variant="catalog" />
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <div className="flex flex-wrap items-center justify-center gap-2 border-t border-[#eae5d9] pt-8">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                aria-label={content.productsPage.previousPageLabel}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#eae5d9] bg-white text-[#1e1b16] transition-colors hover:bg-[#efe9db] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              {pageSlots.map((slot, idx) => {
                if (slot === 'ellipsis') {
                  return (
                    <span key={`gap-${idx}`} className="px-1.5 text-xs font-medium text-[#6b655b]">
                      {PAGE_GAP_ELLIPSIS}
                    </span>
                  );
                }
                const pageNumLabel = String(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setCurrentPage(slot)}
                    aria-current={slot === safePage ? 'page' : undefined}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors ${
                      slot === safePage
                        ? 'bg-[#1e1b16] text-white'
                        : 'border border-[#eae5d9] bg-white text-[#1e1b16] hover:bg-[#efe9db]'
                    }`}
                  >
                    {pageNumLabel}
                  </button>
                );
              })}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                aria-label={content.productsPage.nextPageLabel}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#eae5d9] bg-white text-[#1e1b16] transition-colors hover:bg-[#efe9db] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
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
          className="fixed inset-0 z-50 flex justify-start bg-[#1e1b16]/50 backdrop-blur-xs lg:hidden"
        >
          <div className="flex h-full w-full max-w-sm flex-col overflow-y-auto bg-[#f7f4ec] p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#eae5d9] pb-3">
              <span className="font-serif text-lg font-semibold text-[#1e1b16]">
                {content.productsPage.filterByHeading}
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label={content.nav.menuCloseLabel}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#eae5d9] bg-white text-[#1e1b16] hover:bg-[#efe9db]"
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
      key={`${urlCategory}::${urlQuery}`}
      products={products}
      categories={categories}
      urlCategory={urlCategory}
      urlQuery={urlQuery}
    />
  );
}
