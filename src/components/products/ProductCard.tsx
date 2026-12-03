'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { Check, Heart, MessageCircle, ShoppingBag } from 'lucide-react';
import { useCart } from '@/components/products/CartProvider';
import { useShortlist } from '@/components/products/ShortlistProvider';
import { content } from '@/content/site';
import type { ProductItem } from '@/data/sample-catalog';
import { isCartPurchasableProduct } from '@/lib/commerce';
import { buildProductWhatsAppUrl, formatInrPrice } from '@/lib/whatsapp';

interface ProductCardProps {
  product: ProductItem;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const { isSaved, toggleItem } = useShortlist();
  const [justAdded, setJustAdded] = useState(false);

  const saved = isSaved(product.slug);
  const primaryImage = product.images[0];
  const whatsappUrl = buildProductWhatsAppUrl(product.name, product.slug);
  const isAvailable = product.status === 'available';
  const canAddToCart = isCartPurchasableProduct(product);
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
  const shortlistActionLabel = saved
    ? content.productCard.removeFromShortlistLabel
    : content.productCard.addToShortlistLabel;

  const handleToggleShortlist = () => {
    toggleItem({
      id: product.id,
      slug: product.slug,
      name: product.name,
      categoryName: product.categoryName,
      imageUrl: primaryImage?.url ?? '',
      price: product.price,
      mrp: product.mrp,
    });
  };

  const handleAddToCart = () => {
    if (!canAddToCart || typeof product.price !== 'number') {
      return;
    }
    addItem(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        categorySlug: product.categorySlug,
        categoryName: product.categoryName,
        imageUrl: primaryImage?.url ?? '/images/logo.svg',
        price: product.price,
        mrp: product.mrp,
        maxStock: Math.max(1, product.stockQty ?? 15),
      },
      1,
    );
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white shadow-[0_6px_20px_rgba(0,0,0,0.07)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#c9a227]/70 hover:shadow-[0_18px_36px_rgba(0,0,0,0.14)]">
      <div className="relative aspect-square overflow-hidden bg-[#f8f9fa]">
        <Link href={`/products/${product.slug}`} className="relative block h-full w-full">
          {primaryImage ? (
            <Image
              src={primaryImage.url}
              alt={primaryImage.alt}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : null}
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {discountBadge ? (
            <span className="rounded-md bg-[#dc2626] px-2 py-0.5 text-[11px] font-bold tracking-wide text-white shadow-sm">
              {discountBadge}
            </span>
          ) : null}
          {product.featured ? (
            <span className="rounded-md bg-[#111113]/85 px-2 py-0.5 text-[11px] font-semibold text-[#f5c518] backdrop-blur-sm">
              {content.productCard.featuredBadge}
            </span>
          ) : null}
          {!isAvailable ? (
            <span className="rounded-md bg-[#1d1d1f]/85 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
              {content.productCard.soldOutBadge}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={handleToggleShortlist}
          aria-label={shortlistActionLabel}
          aria-pressed={saved}
          title={shortlistActionLabel}
          className={`absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all ${
            saved
              ? 'border-[#dc2626]/20 bg-white text-[#dc2626] shadow-sm'
              : 'border-[#e5e7eb] bg-white/90 text-[#6e6e73] backdrop-blur-sm hover:border-[#d2d2d7] hover:text-[#dc2626]'
          }`}
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-[#dc2626]' : ''}`} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#6e6e73]">
          <span className="truncate">{categoryLabel}</span>
          <span
            className={`shrink-0 font-semibold ${isAvailable ? 'text-[#15803d]' : 'text-[#6e6e73]'}`}
          >
            {isAvailable ? content.productCard.availableBadge : content.productCard.soldOutBadge}
          </span>
        </div>

        <Link href={`/products/${product.slug}`} className="mt-1.5 block">
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight text-[#1d1d1f] transition-colors group-hover:text-[#9a7b16]">
            {product.name}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6e6e73] sm:text-sm">
          {product.shortDescription}
        </p>

        <div className="mt-auto pt-3.5">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-2">
              {typeof product.price === 'number' ? (
                <>
                  <span className="text-lg font-bold text-[#1d1d1f]">
                    {formatInrPrice(product.price)}
                  </span>
                  {typeof product.mrp === 'number' && product.mrp > product.price ? (
                    <span className="text-xs text-[#6e6e73] line-through">
                      {formatInrPrice(product.mrp)}
                    </span>
                  ) : null}
                </>
              ) : (
                <span className="text-sm font-semibold text-[#1d1d1f]">
                  {content.productCard.enquireForPrice}
                </span>
              )}
            </div>
            <span className="text-[11px] font-medium text-[#6e6e73]">{product.brandName}</span>
          </div>

          <div className="flex flex-col gap-2">
            {canAddToCart ? (
              <>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#f5c518] px-4 text-xs font-bold text-[#1d1d1f] shadow-xs transition-colors hover:bg-[#e5b510]"
                >
                  {justAdded ? (
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    {justAdded
                      ? content.productCard.addedToCartLabel
                      : content.productCard.addToCartLabel}
                  </span>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={`/products/${product.slug}`}
                    className="inline-flex h-9 items-center justify-center rounded-xl border border-[#e5e7eb] bg-[#f8f9fa] px-2 text-xs font-semibold text-[#1d1d1f] transition-colors hover:border-[#d2d2d7] hover:bg-[#f0f1f4]"
                  >
                    {content.productCard.viewDetailsLabel}
                  </Link>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#e5e7eb] bg-white px-2 text-xs font-semibold text-[#15803d] transition-colors hover:bg-[#f0fdf4]"
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{content.nav.whatsappCta}</span>
                  </a>
                </div>
              </>
            ) : (
              <>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#f5c518] px-4 text-xs font-bold text-[#1d1d1f] shadow-xs transition-colors hover:bg-[#e5b510]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{content.productCard.whatsappQuickCta}</span>
                </a>
                <Link
                  href={`/products/${product.slug}`}
                  className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-[#e5e7eb] bg-[#f8f9fa] px-3 text-xs font-semibold text-[#1d1d1f] transition-colors hover:border-[#d2d2d7] hover:bg-[#f0f1f4]"
                >
                  {content.productCard.viewDetailsLabel}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
