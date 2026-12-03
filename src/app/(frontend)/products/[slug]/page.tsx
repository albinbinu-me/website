import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone, Sparkles } from 'lucide-react';
import { ProductCard } from '@/components/products/ProductCard';
import { ProductAddToCartButton } from '@/components/products/ProductAddToCartButton';
import { ProductGallery } from '@/components/products/ProductGallery';
import { ProductShortlistButton } from '@/components/products/ProductShortlistButton';
import { content } from '@/content/site';
import { getProductBySlugFromCms, getProductsFromCms } from '@/lib/cms';
import { isCartPurchasableProduct, isQuoteOnlyCategory } from '@/lib/commerce';
import { buildProductWhatsAppUrl, formatInrPrice } from '@/lib/whatsapp';

export const revalidate = 180;

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlugFromCms(slug);
  if (!product) {
    return { title: content.seo.pages.products.title };
  }
  return {
    title: product.name,
    description: product.shortDescription,
    openGraph: {
      title: product.name,
      description: product.shortDescription,
      images: product.images[0] ? [{ url: product.images[0].url }] : undefined,
    },
  };
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const [product, allProducts] = await Promise.all([
    getProductBySlugFromCms(slug),
    getProductsFromCms(),
  ]);

  if (!product) {
    notFound();
  }

  const related = allProducts
    .filter((item) => item.categorySlug === product.categorySlug && item.slug !== product.slug)
    .slice(0, 4);

  const whatsappUrl = buildProductWhatsAppUrl(product.name, product.slug);
  const isAvailable = product.status === 'available';
  const brandLine = `${content.productDetail.brandLabel}: ${product.brandName}`;
  const discountPercent =
    typeof product.price === 'number' &&
    typeof product.mrp === 'number' &&
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;
  const discountBadge =
    discountPercent > 0 ? `${discountPercent}${content.productCard.discountSuffix}` : null;
  const savingsAmount =
    typeof product.price === 'number' &&
    typeof product.mrp === 'number' &&
    product.mrp > product.price
      ? product.mrp - product.price
      : 0;
  const youSaveBadge =
    savingsAmount > 0
      ? `${content.productDetail.youSavePrefix} ${formatInrPrice(savingsAmount)}`
      : null;
  const highlightItems = product.specs.slice(0, 3).map((spec) => `${spec.label}: ${spec.value}`);
  const shortlistItem = {
    id: product.id,
    slug: product.slug,
    name: product.name,
    categoryName: product.categoryName,
    imageUrl: product.images[0]?.url ?? '',
    price: product.price,
    mrp: product.mrp,
  };
  const canAddToCart = isCartPurchasableProduct(product);
  const quoteOnly = isQuoteOnlyCategory(product.categorySlug);
  const cartItem =
    canAddToCart && typeof product.price === 'number'
      ? {
          id: product.id,
          slug: product.slug,
          name: product.name,
          categorySlug: product.categorySlug,
          categoryName: product.categoryName,
          imageUrl: product.images[0]?.url ?? '/images/logo.svg',
          price: product.price,
          mrp: product.mrp,
          maxStock: Math.max(1, product.stockQty ?? 15),
        }
      : null;

  return (
    <div className="bg-white py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav
          aria-label={content.productDetail.breadcrumbsProducts}
          className="mb-8 flex flex-wrap items-center gap-2 text-xs text-[#6e6e73]"
        >
          <Link href="/" className="hover:text-[#1d1d1f]">
            {content.productDetail.breadcrumbsHome}
          </Link>
          <span>{content.productDetail.breadcrumbSeparator}</span>
          <Link href="/products" className="hover:text-[#1d1d1f]">
            {content.productDetail.breadcrumbsProducts}
          </Link>
          <span>{content.productDetail.breadcrumbSeparator}</span>
          <Link
            href={`/products?category=${product.categorySlug}`}
            className="hover:text-[#1d1d1f]"
          >
            {product.categoryName}
          </Link>
          <span>{content.productDetail.breadcrumbSeparator}</span>
          <span className="font-medium text-[#1d1d1f]">{product.name}</span>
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
                  className="rounded-full bg-[#f5f5f7] px-3 py-1 text-xs font-semibold text-[#1d1d1f]"
                >
                  {product.categoryName}
                </Link>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    isAvailable ? 'bg-emerald-50 text-[#15803d]' : 'bg-[#f5f5f7] text-[#6e6e73]'
                  }`}
                >
                  {isAvailable
                    ? content.productCard.availableBadge
                    : content.productCard.soldOutBadge}
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl">
                {product.name}
              </h1>
              <p className="mt-2 text-sm font-medium text-[#6e6e73]">{brandLine}</p>
            </div>

            <div className="rounded-2xl border border-[#e5e7eb] bg-[#fbfbfd] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">
                {content.productDetail.priceLabel}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                {typeof product.price === 'number' ? (
                  <>
                    <span className="text-3xl font-bold text-[#1d1d1f]">
                      {formatInrPrice(product.price)}
                    </span>
                    {typeof product.mrp === 'number' && product.mrp > product.price ? (
                      <span className="text-sm text-[#6e6e73] line-through">
                        {formatInrPrice(product.mrp)}
                      </span>
                    ) : null}
                    {discountBadge ? (
                      <span className="rounded-md bg-[#dc2626] px-2.5 py-0.5 text-xs font-bold text-white">
                        {discountBadge}
                      </span>
                    ) : null}
                    {youSaveBadge ? (
                      <span className="rounded-full bg-[#15803d]/10 px-3 py-1 text-xs font-semibold text-[#15803d]">
                        {youSaveBadge}
                      </span>
                    ) : null}
                  </>
                ) : (
                  <span className="text-lg font-semibold text-[#1d1d1f]">
                    {content.productCard.enquireForPrice}
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#6e6e73]">
                {quoteOnly
                  ? content.productDetail.quoteOnlyNote
                  : content.productDetail.showroomNote}
              </p>
            </div>

            <div className="space-y-3">
              {cartItem ? <ProductAddToCartButton item={cartItem} /> : null}
              <div className="flex flex-wrap gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex h-12 min-w-[180px] flex-1 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold shadow-xs transition-colors ${
                    cartItem
                      ? 'border border-[#15803d] bg-white text-[#15803d] hover:bg-[#f0fdf4]'
                      : 'bg-[#f5c518] text-[#1d1d1f] hover:bg-[#e5b510]'
                  }`}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{content.productDetail.enquireWhatsappCta}</span>
                </a>
                <ProductShortlistButton item={shortlistItem} />
                <a
                  href={content.contact.phoneHref}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#1d1d1f] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#333336]"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span>{content.productDetail.callNowCta}</span>
                </a>
                <Link
                  href={`/contact?product=${encodeURIComponent(product.name)}`}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#d2d2d7] bg-white px-5 text-sm font-semibold text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7]"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{content.productDetail.enquireFormCta}</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#e2e8f0] bg-[#f4f7fa] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1d1d1f]">
                  <Sparkles className="h-4 w-4 text-[#9a7b16]" aria-hidden="true" />
                  <span>{content.productDetail.highlightsHeading}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#4b5563]">
                  {product.shortDescription}
                </p>
                {highlightItems.length > 0 ? (
                  <ul className="mt-3 space-y-1.5">
                    {highlightItems.map((line) => (
                      <li
                        key={line}
                        className="flex items-start gap-2 text-xs font-medium text-[#1d1d1f]"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803d]"
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="rounded-2xl border border-[#e5e7eb] bg-[#f5f5f7] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1d1d1f]">
                  <MapPin className="h-4 w-4 text-[#15803d]" aria-hidden="true" />
                  <span>{content.productDetail.showroomVisitHeading}</span>
                </div>
                <p className="mt-2 text-xs font-semibold text-[#1d1d1f]">
                  {content.contact.addressLine1}
                </p>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#4b5563]">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#6e6e73]" aria-hidden="true" />
                  <span>{content.productDetail.showroomVisitHours}</span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#6e6e73]">
                  {content.productDetail.showroomVisitNote}
                </p>
              </div>
            </div>

            <div className="space-y-2 border-t border-[#f0f0f3] pt-6">
              <h2 className="text-base font-semibold text-[#1d1d1f]">
                {content.productDetail.descriptionHeading}
              </h2>
              <p className="text-sm leading-relaxed text-[#6e6e73]">{product.description}</p>
            </div>

            {product.specs.length > 0 ? (
              <div className="space-y-3 border-t border-[#f0f0f3] pt-6">
                <h2 className="text-base font-semibold text-[#1d1d1f]">
                  {content.productDetail.specsHeading}
                </h2>
                <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {product.specs.map((spec) => (
                    <div
                      key={`${spec.label}-${spec.value}`}
                      className="rounded-xl border border-[#e8e8ed] bg-[#fbfbfd] px-4 py-3 text-sm"
                    >
                      <dt className="text-xs font-medium text-[#6e6e73]">{spec.label}</dt>
                      <dd className="mt-0.5 font-semibold text-[#1d1d1f]">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
          </div>
        </div>

        {related.length > 0 ? (
          <section className="mt-16 border-t border-[#e8e8ed] pt-12">
            <h2 className="text-2xl font-semibold tracking-tight text-[#1d1d1f]">
              {content.productDetail.relatedHeading}
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
