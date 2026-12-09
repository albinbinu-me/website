import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, Clock, MapPin, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import { ProductCard } from '@/components/products/ProductCard';
import { ProductDetailTracker } from '@/components/products/ProductDetailTracker';
import { ProductGallery } from '@/components/products/ProductGallery';
import { ProductPurchasePanel } from '@/components/products/ProductPurchasePanel';
import {
  ProductReviewsSection,
  type ProductReviewsInitialData,
} from '@/components/products/ProductReviewsSection';
import { RecommendedProductsStrip } from '@/components/products/RecommendedProductsStrip';
import { content } from '@/content/site';
import { getCustomerSession } from '@/lib/auth';
import { getProductBySlugFromCms, getProductsFromCms } from '@/lib/cms';
import { isCartPurchasableProduct, isQuoteOnlyCategory } from '@/lib/commerce';
import { getOrReadAnonSessionId } from '@/lib/customer-activity';
import { dbQuery } from '@/lib/db';
import { getPersonalizedRecommendations } from '@/lib/recommendations';
import { buildProductWhatsAppUrl, formatInrPrice } from '@/lib/whatsapp';

export const revalidate = 60;

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

const CARE_GUIDE_BY_GROUP: Record<string, string> = {
  grass:
    'Rinse monthly with clean water and brush gently against the turf pile. Use 20/30mm HDPE drain cell underneath on concrete terraces.',
  'drain-cell':
    'Interlock perimeter male/female snaps directly over waterproofed terrace screed before rolling geo-textile or turf.',
  clocks:
    'Dust lightly with a dry microfibre cloth; avoid damp sprays near brass dials and use standard AA carbon-zinc cells.',
  fountains:
    'Top up distilled or filtered water to submerge the low-noise pump completely and clean resin bowls every 2–3 weeks.',
  'wall-paneling':
    'Install with neutral-cure construction adhesive or hidden clip tracks; wipe fluted grooves with a soft dry brush.',
};

const DEFAULT_CARE_GUIDE =
  'Wipe gently with a soft dry or lightly dampened microfibre cloth. Avoid abrasive chemicals to preserve surface finish.';
const REPLACEMENT_SUMMARY =
  'Eligible home decor items qualify for 7-day unopened showroom exchange at Kottoli or 48-hour transit damage replacement.';
const CARE_INTRO_LABEL = 'Crafted for everyday Kerala interiors';
const BE_FIRST_REVIEW_LABEL = 'Be the first to review';
const FULFILLMENT_SPEC_LABEL = 'Fulfillment';
const FULFILLMENT_SPEC_SHOWROOM = 'Showroom Pickup (Kottoli) & Dispatch';
const FULFILLMENT_SPEC_QUOTE = 'Custom Cut-to-Size / WhatsApp Quote';
const DEPARTMENT_SPEC_LABEL = 'Department';
const CARE_SPEC_LABEL = 'Care & Maintenance';
const OVERVIEW_EYEBROW = 'Product Details & Craftsmanship';
const POLICY_SECTION_HEADING = 'Shipping, Pickup & Replacement Policy';

async function loadInitialReviews(slug: string): Promise<ProductReviewsInitialData> {
  try {
    const res = await dbQuery<{
      id: number;
      customer_name: string;
      rating: number;
      title: string;
      comment: string;
      verified_purchase: boolean;
      created_at: string;
    }>(
      `SELECT id, customer_name, rating, title, comment, verified_purchase, created_at::text
       FROM portal_product_reviews
       WHERE product_slug = $1 AND status = 'published'
       ORDER BY created_at DESC
       LIMIT 60`,
      [slug],
    );

    const rows = res.rows;
    const totalReviews = rows.length;
    const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let ratingSum = 0;

    for (const r of rows) {
      const clamped = Math.min(5, Math.max(1, r.rating)) as 1 | 2 | 3 | 4 | 5;
      breakdown[clamped] += 1;
      ratingSum += clamped;
    }

    const averageRating = totalReviews > 0 ? Number((ratingSum / totalReviews).toFixed(1)) : 0;

    return {
      averageRating,
      totalReviews,
      breakdown,
      reviews: rows.map((r) => ({
        id: r.id,
        customerName: r.customer_name,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        verifiedPurchase: r.verified_purchase,
        createdAt: r.created_at,
      })),
    };
  } catch {
    return {
      averageRating: 0,
      totalReviews: 0,
      breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      reviews: [],
    };
  }
}

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlugFromCms(slug);

  if (!product) {
    return {
      title: content.productDetail.breadcrumbsProducts,
    };
  }

  return {
    title: product.name,
    description: product.shortDescription,
    openGraph: {
      title: `${product.name} | ${content.brand.name}`,
      description: product.shortDescription,
      images: product.images[0]?.url ? [{ url: product.images[0].url }] : undefined,
    },
  };
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const [product, allProducts, customer, anonSessionId, initialReviews] = await Promise.all([
    getProductBySlugFromCms(slug),
    getProductsFromCms(),
    getCustomerSession(),
    getOrReadAnonSessionId(),
    loadInitialReviews(slug),
  ]);

  if (!product) {
    notFound();
  }

  const recommendations = await getPersonalizedRecommendations({
    customerId: customer?.id ?? null,
    anonSessionId,
    excludeSlug: product.slug,
    categorySlug: product.categorySlug,
    limit: 4,
    preloadedProducts: allProducts,
  });

  const related = allProducts
    .filter((item) => item.categorySlug === product.categorySlug && item.slug !== product.slug)
    .slice(0, 4);

  const whatsappUrl = buildProductWhatsAppUrl(product.name, product.slug);
  const isAvailable = product.status === 'available';
  const quoteOnly = isQuoteOnlyCategory(product.categorySlug);
  const canAddToCart = isCartPurchasableProduct(product);

  const hasSavings =
    typeof product.price === 'number' &&
    typeof product.mrp === 'number' &&
    product.mrp > product.price;
  const discountPercent = hasSavings
    ? Math.round(
        (((product.mrp as number) - (product.price as number)) / (product.mrp as number)) * 100,
      )
    : 0;
  const youSaveAmount = hasSavings ? (product.mrp as number) - (product.price as number) : 0;

  const brandLine = product.subCategory
    ? `${product.brandName} · ${product.subCategory}`
    : `${content.productDetail.brandLabel}: ${product.brandName}`;
  const skuLabel = `SKU: MOD-${product.slug.slice(0, 8).toUpperCase()}`;
  const discountBadge =
    discountPercent > 0 ? `${discountPercent}${content.productCard.discountSuffix}` : '';
  const youSaveBadge =
    youSaveAmount > 0
      ? `${content.productDetail.youSavePrefix} ${formatInrPrice(youSaveAmount)}`
      : '';
  const ratingAnchorText =
    initialReviews.totalReviews > 0
      ? `${initialReviews.averageRating.toFixed(1)} (${initialReviews.totalReviews} ${
          initialReviews.totalReviews === 1 ? 'review' : 'reviews'
        })`
      : BE_FIRST_REVIEW_LABEL;

  const cartItem =
    canAddToCart && typeof product.price === 'number'
      ? {
          id: product.id,
          slug: product.slug,
          name: product.name,
          categorySlug: product.categorySlug,
          categoryName: product.categoryName,
          imageUrl: product.images[0]?.url ?? '/images/logo.png',
          price: product.price,
          mrp: product.mrp,
          maxStock: Math.max(1, product.stockQty ?? 15),
        }
      : null;

  const shortlistItem = {
    id: product.id,
    slug: product.slug,
    name: product.name,
    categoryName: product.categoryName,
    imageUrl: product.images[0]?.url ?? '/images/logo.png',
    price: product.price,
    mrp: product.mrp,
  };

  const careAdvice = CARE_GUIDE_BY_GROUP[product.categorySlug] ?? DEFAULT_CARE_GUIDE;
  const highlightItems = product.specs.slice(0, 4).map((spec) => `${spec.label}: ${spec.value}`);

  const fullSpecRows = [
    { label: DEPARTMENT_SPEC_LABEL, value: product.categoryName },
    { label: content.productDetail.brandLabel, value: product.brandName },
    ...(product.subCategory
      ? [{ label: content.productsPage.subCategoryHeading, value: product.subCategory }]
      : []),
    ...product.specs,
    {
      label: FULFILLMENT_SPEC_LABEL,
      value: quoteOnly ? FULFILLMENT_SPEC_QUOTE : FULFILLMENT_SPEC_SHOWROOM,
    },
    { label: CARE_SPEC_LABEL, value: careAdvice },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    category: product.categoryName,
    brand: { '@type': 'Brand', name: product.brandName },
    image: product.images.map((img) => `${content.brand.domain}${img.url}`),
    ...(initialReviews.totalReviews > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: initialReviews.averageRating,
            reviewCount: initialReviews.totalReviews,
          },
        }
      : {}),
    ...(typeof product.price === 'number'
      ? {
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: product.price,
            availability: isAvailable
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
          },
        }
      : {}),
  };

  return (
    <div className="bg-[#f7f4ec] py-8 sm:py-12">
      <ProductDetailTracker productSlug={product.slug} categorySlug={product.categorySlug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav
          aria-label={content.productDetail.breadcrumbsProducts}
          className="mb-8 flex flex-wrap items-center gap-2 text-xs text-[#6b655b]"
        >
          <Link href="/" className="hover:text-[#a44a1d]">
            {content.productDetail.breadcrumbsHome}
          </Link>
          <span>{content.productDetail.breadcrumbSeparator}</span>
          <Link href="/products" className="hover:text-[#a44a1d]">
            {content.productDetail.breadcrumbsProducts}
          </Link>
          <span>{content.productDetail.breadcrumbSeparator}</span>
          <Link
            href={`/products?category=${product.categorySlug}`}
            className="hover:text-[#a44a1d]"
          >
            {product.categoryName}
          </Link>
          <span>{content.productDetail.breadcrumbSeparator}</span>
          <span className="font-semibold text-[#1e1b16]">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <ProductGallery images={product.images} />
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/products?category=${product.categorySlug}`}
                  className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a44a1d] hover:underline"
                >
                  {product.categoryName}
                </Link>
                <span className="text-[#d6cfc1]">{content.productDetail.breadcrumbSeparator}</span>
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                    isAvailable ? 'bg-[#343d32]/10 text-[#343d32]' : 'bg-[#efe9db] text-[#6b655b]'
                  }`}
                >
                  {isAvailable
                    ? content.productCard.availableBadge
                    : content.productCard.soldOutBadge}
                </span>
                <span className="rounded-full border border-[#eae5d9] bg-white px-3 py-0.5 text-[11px] font-medium text-[#6b655b]">
                  {skuLabel}
                </span>
              </div>

              <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-[#1e1b16] sm:text-4xl">
                {product.name}
              </h1>

              <div className="mt-2.5 flex flex-wrap items-center gap-4">
                <p className="text-sm font-medium text-[#6b655b]">{brandLine}</p>
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#eae5d9] bg-white px-3 py-1 text-xs font-semibold text-[#1e1b16] transition-colors hover:border-[#a44a1d]"
                >
                  <Star className="h-3.5 w-3.5 fill-[#a44a1d] text-[#a44a1d]" aria-hidden="true" />
                  <span>{ratingAnchorText}</span>
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6b655b]">
                {content.productDetail.priceLabel}
              </p>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
                {typeof product.price === 'number' ? (
                  <>
                    <span className="text-3xl font-bold tracking-tight text-[#1e1b16]">
                      {formatInrPrice(product.price)}
                    </span>
                    {typeof product.mrp === 'number' && product.mrp > product.price ? (
                      <span className="text-sm text-[#6b655b] line-through">
                        {formatInrPrice(product.mrp)}
                      </span>
                    ) : null}
                    {discountBadge ? (
                      <span className="rounded-full bg-[#a44a1d] px-2.5 py-0.5 text-xs font-semibold text-white">
                        {discountBadge}
                      </span>
                    ) : null}
                    {youSaveBadge ? (
                      <span className="rounded-full bg-[#343d32]/10 px-3 py-0.5 text-xs font-semibold text-[#343d32]">
                        {youSaveBadge}
                      </span>
                    ) : null}
                  </>
                ) : (
                  <span className="font-serif text-xl font-semibold text-[#1e1b16]">
                    {content.productCard.enquireForPrice}
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#6b655b]">
                {quoteOnly
                  ? content.productDetail.quoteOnlyNote
                  : content.productDetail.showroomNote}
              </p>
            </div>

            <ProductPurchasePanel
              productName={product.name}
              cartItem={cartItem}
              shortlistItem={shortlistItem}
              whatsappUrl={whatsappUrl}
              isAvailable={isAvailable}
              quoteOnly={quoteOnly}
              stockQty={product.stockQty}
            />

            {/* Page 5 Warm Sand Kozhikode Delivery Box */}
            <div className="rounded-2xl border border-[#e3dccb] bg-[#f1ecdf] p-5">
              <div className="flex items-start gap-3">
                <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#a44a1d]" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-semibold text-[#1e1b16]">
                    {content.productDetail.deliveryBoxHeading}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#6b655b]">
                    {content.productDetail.deliveryBoxBody}
                  </p>
                </div>
              </div>
            </div>

            {/* Key Highlights & Showroom Assurance Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#eae5d9] bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1e1b16]">
                  <Sparkles className="h-4 w-4 text-[#a44a1d]" aria-hidden="true" />
                  <span>{content.productDetail.highlightsHeading}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#6b655b]">
                  {product.shortDescription}
                </p>
                {highlightItems.length > 0 ? (
                  <ul className="mt-3 space-y-1.5">
                    {highlightItems.map((line) => (
                      <li
                        key={line}
                        className="flex items-start gap-2 text-xs font-medium text-[#1e1b16]"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#343d32]"
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="rounded-2xl border border-[#eae5d9] bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1e1b16]">
                  <MapPin className="h-4 w-4 text-[#a44a1d]" aria-hidden="true" />
                  <span>{content.productDetail.showroomVisitHeading}</span>
                </div>
                <p className="mt-2 text-xs font-semibold text-[#1e1b16]">
                  {content.contact.addressLine1}
                </p>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#6b655b]">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#6b655b]" aria-hidden="true" />
                  <span>{content.productDetail.showroomVisitHours}</span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#6b655b]">
                  {content.productDetail.showroomVisitNote}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full E-Commerce Overview, Specifications, Care & Policy Band */}
        <section className="mt-14 border-t border-[#eae5d9] pt-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a44a1d]">
                  {OVERVIEW_EYEBROW}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1e1b16]">
                  {content.productDetail.descriptionHeading}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#6b655b]">{product.description}</p>
              </div>

              <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1e1b16]">
                  <ShieldCheck className="h-4 w-4 text-[#a44a1d]" aria-hidden="true" />
                  <span>{POLICY_SECTION_HEADING}</span>
                </div>
                <p className="mt-2 text-xs font-medium text-[#1e1b16]">{CARE_INTRO_LABEL}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6b655b]">
                  {REPLACEMENT_SUMMARY}
                </p>
                <Link
                  href="/help"
                  className="mt-3 inline-block text-xs font-semibold text-[#a44a1d] hover:underline"
                >
                  {content.helpPage.cards[1].ctaLabel}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-[#eae5d9] bg-white">
                <div className="border-b border-[#eae5d9] bg-[#efe9db] px-5 py-3.5">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1e1b16]">
                    {content.productDetail.specsHeading}
                  </h2>
                </div>
                <dl className="divide-y divide-[#eae5d9]">
                  {fullSpecRows.map((spec, idx) => (
                    <div
                      key={`${spec.label}-${idx}`}
                      className={`grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-12 sm:gap-4 ${
                        idx % 2 === 1 ? 'bg-[#faf7ef]' : 'bg-white'
                      }`}
                    >
                      <dt className="text-xs font-semibold text-[#6b655b] sm:col-span-4">
                        {spec.label}
                      </dt>
                      <dd className="text-xs font-medium leading-relaxed text-[#1e1b16] sm:col-span-8">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* Verified Customer Reviews & Login-Gated Review Composer */}
        <ProductReviewsSection
          productSlug={product.slug}
          productName={product.name}
          initialData={initialReviews}
        />

        {/* Personalized Recommendations */}
        <RecommendedProductsStrip
          excludeSlug={product.slug}
          categorySlug={product.categorySlug}
          limit={4}
          initialItems={recommendations.map((rec) => ({
            product: rec.product,
            reason: rec.reason,
          }))}
          heading={content.productDetail.recommendedHeading}
        />

        {/* You May Also Like */}
        {related.length > 0 ? (
          <section className="mt-14 border-t border-[#eae5d9] pt-12">
            <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#1e1b16] sm:text-3xl">
              {content.productDetail.relatedHeading}
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} variant="home" />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
