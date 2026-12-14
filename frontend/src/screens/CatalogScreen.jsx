import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { useGetProductsQuery } from '../slices/productsApiSlice';
import Product from '../components/Product';
import Loader from '../components/Loader';
import Message from '../components/Message';
import Meta from '../components/Meta';
import { content } from '../content/site';

const PAGE_SIZE = 12;

const PRICE_OPTIONS = [
  { value: 'all', label: 'All prices' },
  { value: 'under-2000', label: 'Under ₹2,000' },
  { value: '2000-5000', label: '₹2,000 – ₹5,000' },
  { value: 'above-5000', label: 'Above ₹5,000' },
];

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'savings-desc', label: 'Biggest Savings' },
];

const CatalogScreen = () => {
  const { keyword: urlKeyword = '', pageNumber: routePage } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const urlCategory = searchParams.get('category') || 'all';
  const [localSearch, setLocalSearch] = useState(urlKeyword || searchParams.get('q') || '');
  const [priceRange, setPriceRange] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('featured');
  const [currentPage, setCurrentPage] = useState(Number(routePage) || 1);
  const [showAllCats, setShowAllCats] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setLocalSearch(urlKeyword || searchParams.get('q') || '');
    setCurrentPage(Number(routePage) || 1);
  }, [urlKeyword, routePage, searchParams]);

  // Fetch matching catalog items from backend API so sorting/price filters apply accurately
  const { data, isLoading, error } = useGetProductsQuery({
    keyword: urlKeyword || undefined,
    category: urlCategory !== 'all' ? urlCategory : undefined,
    pageSize: 400,
  });

  const sortedCategories = useMemo(
    () => [...content.categories].sort((a, b) => a.order - b.order),
    []
  );

  const activeCategoryMeta = sortedCategories.find((c) => c.slug === urlCategory);

  const filteredProducts = useMemo(() => {
    const raw = data?.products || [];
    const term = localSearch.trim().toLowerCase();

    const matched = raw.filter((item) => {
      if (inStockOnly && item.countInStock <= 0) return false;
      if (priceRange === 'under-2000' && item.price >= 2000) return false;
      if (priceRange === '2000-5000' && (item.price < 2000 || item.price > 5000)) return false;
      if (priceRange === 'above-5000' && item.price <= 5000) return false;
      if (term) {
        const hay = `${item.name} ${item.brand} ${item.category} ${item.subCategory || ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...matched].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...matched].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'savings-desc') {
      return [...matched].sort((a, b) => {
        const discA = a.mrp && a.mrp > a.price ? (a.mrp - a.price) / a.mrp : 0;
        const discB = b.mrp && b.mrp > b.price ? (b.mrp - b.price) / b.mrp : 0;
        return discB - discA;
      });
    }
    return matched;
  }, [data?.products, inStockOnly, localSearch, priceRange, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const selectCategory = (slug) => {
    setCurrentPage(1);
    setMobileFiltersOpen(false);
    if (urlKeyword) {
      navigate(slug === 'all' ? '/products' : `/products?category=${slug}`);
      return;
    }
    if (slug === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', slug);
    }
    setSearchParams(searchParams);
  };

  const resetAllFilters = () => {
    setLocalSearch('');
    setPriceRange('all');
    setInStockOnly(false);
    setSortBy('featured');
    setCurrentPage(1);
    navigate('/products');
  };

  const visibleSidebarCats = showAllCats ? sortedCategories : sortedCategories.slice(0, 12);

  return (
    <div className="bg-[#f7f4ec] py-8 sm:py-12">
      <Meta
        title={activeCategoryMeta ? `${activeCategoryMeta.name} | ${content.brand.name}` : content.productsPage.title}
        description={activeCategoryMeta?.description || content.productsPage.subtitle}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header / Breadcrumbs */}
        <div className="border-b border-[#eae5d9] pb-6">
          <nav className="mb-3 flex items-center gap-2 text-xs text-[#6b655b]">
            <Link to="/" className="hover:text-[#a44a1d]">
              {content.productDetail.breadcrumbsHome}
            </Link>
            <span>/</span>
            <Link to="/products" className="hover:text-[#a44a1d]">
              Products
            </Link>
            {activeCategoryMeta ? (
              <>
                <span>/</span>
                <span className="font-semibold text-[#1e1b16]">{activeCategoryMeta.name}</span>
              </>
            ) : null}
            {urlKeyword ? (
              <>
                <span>/</span>
                <span className="font-semibold text-[#1e1b16]">Search: &ldquo;{urlKeyword}&rdquo;</span>
              </>
            ) : null}
          </nav>

          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#a44a1d]">
            {content.productsPage.eyebrow}
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-[#1e1b16] sm:text-4xl">
            {activeCategoryMeta
              ? activeCategoryMeta.name
              : urlKeyword
                ? `Results for "${urlKeyword}"`
                : content.productsPage.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#6b655b]">
            {activeCategoryMeta ? activeCategoryMeta.description : content.productsPage.subtitle}
          </p>

          {/* Department Pill Strip */}
          <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => selectCategory('all')}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                urlCategory === 'all'
                  ? 'bg-[#1e1b16] text-white'
                  : 'border border-[#e2dbcc] bg-white text-[#1e1b16] hover:border-[#a44a1d]'
              }`}
            >
              {content.productsPage.allCategoriesLabel}
            </button>
            {sortedCategories.slice(0, 14).map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => selectCategory(cat.slug)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  urlCategory === cat.slug
                    ? 'bg-[#a44a1d] text-white'
                    : 'border border-[#e2dbcc] bg-white text-[#1e1b16] hover:border-[#a44a1d]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Filter Toggle */}
        <div className="mt-5 flex items-center justify-between lg:hidden">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((p) => !p)}
            className="inline-flex items-center gap-2 rounded-full border border-[#d6cfc1] bg-white px-4 py-2 text-xs font-semibold text-[#1e1b16]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{content.productsPage.filterHeading}</span>
          </button>
          <span className="text-xs text-[#6b655b]">
            {filteredProducts.length} pieces
          </span>
        </div>

        {/* Main Grid: Sidebar + Results */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Sidebar Filters */}
          <aside
            className={`${
              mobileFiltersOpen ? 'block' : 'hidden'
            } rounded-2xl border border-[#eae5d9] bg-white p-5 lg:col-span-3 lg:block lg:self-start`}
          >
            <div className="flex items-center justify-between border-b border-[#f1ecdf] pb-3">
              <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#1e1b16]">
                {content.productsPage.filterHeading}
              </h2>
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-[#a44a1d] hover:underline"
              >
                {content.productsPage.clearFiltersLabel}
              </button>
            </div>

            {/* Categories */}
            <div className="border-b border-[#eae5d9] py-4">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#6b655b]">
                Departments
              </p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => selectCategory('all')}
                  className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                    urlCategory === 'all'
                      ? 'bg-[#1e1b16] text-white'
                      : 'text-[#1e1b16] hover:bg-[#f7f4ec]'
                  }`}
                >
                  All 35 Departments
                </button>
                {visibleSidebarCats.map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => selectCategory(cat.slug)}
                    className={`block w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                      urlCategory === cat.slug
                        ? 'bg-[#a44a1d] text-white'
                        : 'text-[#1e1b16] hover:bg-[#f7f4ec]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowAllCats((p) => !p)}
                className="mt-2.5 text-xs font-semibold text-[#a44a1d] hover:underline"
              >
                {showAllCats ? 'Show fewer departments' : 'View all 35 departments'}
              </button>
            </div>

            {/* Price Range */}
            <div className="border-b border-[#eae5d9] py-4">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#6b655b]">
                Price Range
              </p>
              <div className="space-y-1.5">
                {PRICE_OPTIONS.map((opt) => (
                  <label key={opt.value} className="flex cursor-pointer items-center gap-2 text-xs text-[#1e1b16]">
                    <input
                      type="radio"
                      name="priceRange"
                      checked={priceRange === opt.value}
                      onChange={() => {
                        setPriceRange(opt.value);
                        setCurrentPage(1);
                      }}
                      className="accent-[#a44a1d]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Availability */}
            <div className="pt-4">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1e1b16]">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => {
                    setInStockOnly(e.target.checked);
                    setCurrentPage(1);
                  }}
                  className="accent-[#a44a1d]"
                />
                <span>{content.productsPage.inStockOnlyLabel}</span>
              </label>
            </div>
          </aside>

          {/* Main Product Grid Area */}
          <div className="lg:col-span-9">
            {/* Search & Sort Bar */}
            <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#eae5d9] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6b655b]" />
                <input
                  type="text"
                  value={localSearch}
                  onChange={(e) => {
                    setLocalSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder={content.productsPage.searchPlaceholder}
                  className="h-9 w-full rounded-full border border-[#eae5d9] bg-[#f7f4ec]/60 pl-9 pr-8 text-xs text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                />
                {localSearch ? (
                  <button
                    type="button"
                    onClick={() => {
                      setLocalSearch('');
                      setCurrentPage(1);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-2.5 text-[#6b655b] hover:text-[#1e1b16]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <span className="text-xs text-[#6b655b]">
                  Showing {paginatedProducts.length} of {filteredProducts.length} pieces
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="h-9 rounded-full border border-[#eae5d9] bg-white px-3 text-xs font-semibold text-[#1e1b16] focus:border-[#a44a1d] focus:outline-none"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {isLoading ? (
              <Loader />
            ) : error ? (
              <Message variant="danger">
                {error?.data?.message || error.error}
              </Message>
            ) : paginatedProducts.length === 0 ? (
              <div className="rounded-3xl border border-[#eae5d9] bg-white px-6 py-14 text-center">
                <h2 className="font-serif text-2xl font-semibold text-[#1e1b16]">
                  {content.productsPage.emptyTitle}
                </h2>
                <p className="mt-2 text-sm text-[#6b655b]">
                  {content.productsPage.emptyDescription}
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-5 rounded-full bg-[#a44a1d] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#8b3c15]"
                >
                  {content.productsPage.clearFiltersLabel}
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {paginatedProducts.map((product) => (
                    <Product key={product._id} product={product} variant="catalog" />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 ? (
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="inline-flex h-9 items-center gap-1 rounded-full border border-[#d6cfc1] bg-white px-3.5 text-xs font-semibold text-[#1e1b16] disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Previous</span>
                    </button>
                    <span className="px-3 text-xs font-semibold text-[#6b655b]">
                      Page {safePage} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="inline-flex h-9 items-center gap-1 rounded-full border border-[#d6cfc1] bg-white px-3.5 text-xs font-semibold text-[#1e1b16] disabled:opacity-40"
                    >
                      <span>Next</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CatalogScreen;
