'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Check, Heart } from 'lucide-react';
import { useCart } from '@/components/products/CartProvider';
import { useShortlist } from '@/components/products/ShortlistProvider';
import { content } from '@/content/site';
import type { ProductItem } from '@/data/sample-catalog';
import { isCartPurchasableProduct } from '@/lib/commerce';
import { buildProductWhatsAppUrl, formatInrPrice } from '@/lib/whatsapp';

interface ProductCardProps {
  product: ProductItem;
  variant?: 'home' | 'catalog';
}

export function ProductCard({ product, variant = 'home' }: ProductCardProps) {
  const { addItem } = useCart();
  const { isSaved, toggleItem } = useShortlist();
  const [justAdded, setJustAdded] = useState(false);

  const saved = isSaved(product.slug);
  const primaryImage = product.images[0];
  const whatsappUrl = buildProductWhatsAppUrl(product.name, product.slug);
  const isAvailable = product.status === 'available';
  const canAddToCart = isCartPurchasableProduct(product);

  const discountPercent =
    typeof product.price === 'number' &&
    typeof product.mrp === 'number' &&
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const statusTag = !isAvailable
    ? content.productCard.soldOutBadge.toUpperCase()
    : discountPercent > 0
      ? `${discountPercent}% OFF · ${content.productCard.availableBadge.toUpperCase()}`
      : content.productCard.availableBadge.toUpperCase();

  const catalogTag = !isAvailable
    ? content.productCard.soldOutBadge
    : discountPercent > 0
      ? `${discountPercent}% OFF`
      : content.productCard.availableBadge;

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
        imageUrl: primaryImage?.url ?? '/images/logo.png',
        price: product.price,
        mrp: product.mrp,
        maxStock: Math.max(1, product.stockQty ?? 15),
      },
      1,
    );
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  const shortlistAriaLabel = saved
    ? content.productCard.removeFromShortlistLabel
    : content.productCard.addToShortlistLabel;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#eae5d9] bg-white p-3.5 transition-all duration-300 hover:-translate-y-1 hover:border-[#d6cfc1] hover:shadow-[0_16px_38px_-14px_rgba(30,27,22,0.14)]">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-[#f1ecdf]">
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

        <button
          type="button"
          onClick={handleToggleShortlist}
          aria-label={shortlistAriaLabel}
          className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#1e1b16] opacity-90 shadow-xs backdrop-blur-xs transition-all hover:scale-105 hover:bg-white"
        >
          <Heart
            className={saved ? 'h-3.5 w-3.5 fill-[#a44a1d] text-[#a44a1d]' : 'h-3.5 w-3.5'}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col pt-3.5">
        {variant === 'catalog' && !isAvailable ? (
          <span className="inline-flex w-fit rounded-md bg-[#efe9db] px-2 py-0.5 text-[10px] font-semibold text-[#1e1b16]">
            {catalogTag}
          </span>
        ) : (
          <p
            className={`text-[10px] font-bold tracking-[0.06em] ${
              !isAvailable
                ? 'text-[#6b655b]'
                : variant === 'catalog' && discountPercent === 0
                  ? 'text-[#6b655b]'
                  : 'text-[#a44a1d]'
            }`}
          >
            {variant === 'catalog' ? catalogTag : statusTag}
          </p>
        )}

        <Link href={`/products/${product.slug}`} className="mt-1.5 block">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-[#1e1b16] transition-colors group-hover:text-[#a44a1d]">
            {product.name}
          </h3>
        </Link>

        <div className="mt-2.5">
          {typeof product.price === 'number' ? (
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-bold text-[#1e1b16]">
                {formatInrPrice(product.price)}
              </span>
              {typeof product.mrp === 'number' && product.mrp > product.price ? (
                <span className="text-xs text-[#8c8478] line-through">
                  {formatInrPrice(product.mrp)}
                </span>
              ) : null}
            </div>
          ) : (
            <Link
              href={`/products/${product.slug}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#a44a1d] hover:underline"
            >
              <span>{content.productCard.enquireForPrice}</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2 pt-1">
          {canAddToCart ? (
            <button
              type="button"
              onClick={handleAddToCart}
              className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                variant === 'home'
                  ? 'bg-[#1e1b16] text-white hover:bg-[#343d32]'
                  : 'bg-[#a44a1d] text-white hover:bg-[#8d3e17]'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{content.productCard.addedToCartLabel}</span>
                </>
              ) : (
                <span>{content.productCard.addToCartLabel}</span>
              )}
            </button>
          ) : (
            <Link
              href={`/products/${product.slug}`}
              className="inline-flex h-9 flex-1 items-center justify-center rounded-full bg-[#1e1b16] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#343d32]"
            >
              {content.productCard.viewDetailsLabel}
            </Link>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center justify-center rounded-full border border-[#d6cfc1] px-3.5 text-xs font-medium text-[#1e1b16] transition-colors hover:border-[#1e1b16] hover:bg-[#f7f4ec]"
          >
            {content.footer.whatsappDirectCta}
          </a>
        </div>
      </div>
    </article>
  );
}
