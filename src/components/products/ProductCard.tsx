import Image from 'next/image';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { content } from '@/content/site';
import type { ProductItem } from '@/data/sample-catalog';
import { buildProductWhatsAppUrl, formatInrPrice } from '@/lib/whatsapp';

interface ProductCardProps {
  product: ProductItem;
}

export function ProductCard({ product }: ProductCardProps) {
  const primaryImage = product.images[0];
  const whatsappUrl = buildProductWhatsAppUrl(product.name, product.slug);
  const isAvailable = product.status === 'available';
  const categoryLabel = product.subCategory
    ? `${product.categoryName} · ${product.subCategory}`
    : product.categoryName;
  const discountPercent =
    typeof product.price === 'number' &&
    typeof product.mrp === 'number' &&
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;
  const discountBadge =
    discountPercent > 0 ? `${discountPercent}${content.productCard.discountSuffix}` : null;

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-[#e8e8ed] bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-[#d2d2d7] hover:shadow-md">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-square overflow-hidden bg-[#f5f5f7]"
      >
        {primaryImage ? (
          <Image
            src={primaryImage.url}
            alt={primaryImage.alt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : null}

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {product.featured ? (
            <span className="rounded-full bg-[#111113]/85 px-2.5 py-1 text-[11px] font-semibold text-[#f5c518] backdrop-blur-sm">
              {content.productCard.featuredBadge}
            </span>
          ) : null}
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm ${
              isAvailable ? 'bg-white/90 text-[#15803d]' : 'bg-[#1d1d1f]/85 text-white'
            }`}
          >
            {isAvailable ? content.productCard.availableBadge : content.productCard.soldOutBadge}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#6e6e73]">
          <span className="truncate">{categoryLabel}</span>
          <span className="shrink-0">{product.brandName}</span>
        </div>

        <Link href={`/products/${product.slug}`} className="mt-1.5 block">
          <h3 className="line-clamp-2 text-base font-semibold tracking-tight text-[#1d1d1f] transition-colors group-hover:text-[#9a7b16]">
            {product.name}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#6e6e73]">
          {product.shortDescription}
        </p>

        <div className="mt-auto pt-4">
          <div className="mb-3 flex flex-wrap items-baseline gap-2">
            {typeof product.price === 'number' ? (
              <>
                <span className="text-lg font-semibold text-[#1d1d1f]">
                  {formatInrPrice(product.price)}
                </span>
                {typeof product.mrp === 'number' && product.mrp > product.price ? (
                  <span className="text-xs text-[#6e6e73] line-through">
                    {formatInrPrice(product.mrp)}
                  </span>
                ) : null}
                {discountBadge ? (
                  <span className="rounded-full bg-[#15803d]/10 px-2 py-0.5 text-[10px] font-semibold text-[#15803d]">
                    {discountBadge}
                  </span>
                ) : null}
              </>
            ) : (
              <span className="text-sm font-semibold text-[#1d1d1f]">
                {content.productCard.enquireForPrice}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href={`/products/${product.slug}`}
              className="inline-flex h-10 items-center justify-center rounded-full border border-[#d2d2d7] bg-[#f5f5f7] px-3 text-xs font-semibold text-[#1d1d1f] transition-colors hover:bg-[#e8e8ed]"
            >
              {content.productCard.viewDetailsLabel}
            </Link>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#1d1d1f] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#15803d]"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{content.nav.whatsappCta}</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
