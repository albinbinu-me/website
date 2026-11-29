import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { ProductCard } from '@/components/products/ProductCard';
import { ProductGallery } from '@/components/products/ProductGallery';
import { content } from '@/content/site';
import { getProductBySlugFromCms, getProductsFromCms } from '@/lib/cms';
import { buildProductWhatsAppUrl, formatInrPrice } from '@/lib/whatsapp';

export const revalidate = 3600;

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

            <div className="rounded-2xl border border-[#e8e8ed] bg-[#fbfbfd] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">
                {content.productDetail.priceLabel}
              </p>
              <div className="mt-1 flex items-baseline gap-3">
                {typeof product.price === 'number' ? (
                  <>
                    <span className="text-2xl font-semibold text-[#1d1d1f]">
                      {formatInrPrice(product.price)}
                    </span>
                    {typeof product.mrp === 'number' && product.mrp > product.price ? (
                      <span className="text-sm text-[#6e6e73] line-through">
                        {formatInrPrice(product.mrp)}
                      </span>
                    ) : null}
                  </>
                ) : (
                  <span className="text-lg font-semibold text-[#1d1d1f]">
                    {content.productCard.enquireForPrice}
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#6e6e73]">
                {content.productDetail.showroomNote}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#15803d] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#166534]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{content.productDetail.enquireWhatsappCta}</span>
              </a>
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
                <dl className="divide-y divide-[#f0f0f3] overflow-hidden rounded-2xl border border-[#e8e8ed]">
                  {product.specs.map((spec) => (
                    <div
                      key={`${spec.label}-${spec.value}`}
                      className="grid grid-cols-3 gap-4 bg-white px-4 py-3 text-sm"
                    >
                      <dt className="font-medium text-[#6e6e73]">{spec.label}</dt>
                      <dd className="col-span-2 font-medium text-[#1d1d1f]">{spec.value}</dd>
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
