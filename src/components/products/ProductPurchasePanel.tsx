'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, Heart, Mail, MessageCircle, Minus, Phone, Plus, ShoppingBag } from 'lucide-react';
import { useCart, type CartItem } from '@/components/products/CartProvider';
import { useShortlist, type ShortlistItem } from '@/components/products/ShortlistProvider';
import { content } from '@/content/site';

interface ProductPurchasePanelProps {
  productName: string;
  cartItem: Omit<CartItem, 'quantity'> | null;
  shortlistItem: ShortlistItem;
  whatsappUrl: string;
  isAvailable: boolean;
  quoteOnly: boolean;
  stockQty?: number;
}

const OUT_OF_STOCK_NOTE =
  'Currently sold out in showroom — tap WhatsApp for restock alerts or similar alternatives.';
const QUOTE_PRIMARY_CTA = 'Get live quote on WhatsApp';

export function ProductPurchasePanel({
  productName,
  cartItem,
  shortlistItem,
  whatsappUrl,
  isAvailable,
  quoteOnly,
  stockQty,
}: ProductPurchasePanelProps) {
  const { addItem } = useCart();
  const { isSaved, toggleItem } = useShortlist();
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const saved = isSaved(shortlistItem.slug);
  const maxStock = cartItem ? Math.max(1, cartItem.maxStock) : 15;
  const stockCountLabel =
    isAvailable && !quoteOnly && typeof stockQty === 'number' && stockQty > 0
      ? `${stockQty} pieces ready at Kottoli`
      : null;
  const shortlistLabel = saved
    ? content.productCard.removeFromShortlistLabel
    : content.productCard.addToShortlistLabel;
  const whatsappLabel = quoteOnly ? QUOTE_PRIMARY_CTA : content.productDetail.enquireWhatsappCta;
  const contactHref = `/contact?product=${encodeURIComponent(productName)}`;

  function handleAddToCart() {
    if (!cartItem) {
      return;
    }
    addItem(cartItem, quantity);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  }

  return (
    <div className="space-y-3.5">
      {stockCountLabel ? (
        <p className="text-xs font-medium text-[#343d32]">{stockCountLabel}</p>
      ) : null}

      {cartItem && isAvailable ? (
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex h-12 items-center rounded-full border border-[#eae5d9] bg-white px-1.5">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label={content.cartDrawer.decreaseQtyLabel}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1e1b16] transition-colors hover:bg-[#f1ecdf]"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="min-w-9 text-center text-sm font-semibold tabular-nums text-[#1e1b16]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
              disabled={quantity >= maxStock}
              aria-label={content.cartDrawer.increaseQtyLabel}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1e1b16] transition-colors hover:bg-[#f1ecdf] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            className="inline-flex h-12 min-w-[200px] flex-1 items-center justify-center gap-2 rounded-full bg-[#a44a1d] px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#8d3e17]"
          >
            {justAdded ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {justAdded
                ? content.productCard.addedToCartLabel
                : content.productCard.addToCartLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggleItem(shortlistItem)}
            aria-pressed={saved}
            aria-label={shortlistLabel}
            className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-colors ${
              saved
                ? 'border-[#a44a1d]/40 bg-[#a44a1d]/10 text-[#a44a1d]'
                : 'border-[#eae5d9] bg-white text-[#1e1b16] hover:border-[#1e1b16]'
            }`}
          >
            <Heart className={`h-4 w-4 ${saved ? 'fill-[#a44a1d]' : ''}`} aria-hidden="true" />
          </button>
        </div>
      ) : !isAvailable ? (
        <p className="rounded-xl border border-[#eae5d9] bg-[#f1ecdf] px-4 py-3 text-xs font-medium text-[#6b655b]">
          {OUT_OF_STOCK_NOTE}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2.5">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex h-11 min-w-[180px] flex-1 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors ${
            cartItem && isAvailable
              ? 'border border-[#1e1b16] bg-white text-[#1e1b16] hover:bg-[#1e1b16] hover:text-white'
              : 'bg-[#a44a1d] text-white hover:bg-[#8d3e17]'
          }`}
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>{whatsappLabel}</span>
        </a>

        {!(cartItem && isAvailable) ? (
          <button
            type="button"
            onClick={() => toggleItem(shortlistItem)}
            aria-pressed={saved}
            className={`inline-flex h-11 items-center justify-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors ${
              saved
                ? 'border-[#a44a1d]/40 bg-[#a44a1d]/10 text-[#a44a1d]'
                : 'border-[#eae5d9] bg-white text-[#1e1b16] hover:border-[#1e1b16]'
            }`}
          >
            <Heart className={`h-4 w-4 ${saved ? 'fill-[#a44a1d]' : ''}`} aria-hidden="true" />
            <span>{shortlistLabel}</span>
          </button>
        ) : null}

        <a
          href={content.contact.phoneHref}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#eae5d9] bg-[#f1ecdf] px-5 text-sm font-semibold text-[#1e1b16] transition-colors hover:border-[#1e1b16] hover:bg-white"
        >
          <Phone className="h-4 w-4" aria-hidden="true" />
          <span>{content.productDetail.callNowCta}</span>
        </a>

        <Link
          href={contactHref}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#eae5d9] bg-white px-5 text-sm font-semibold text-[#1e1b16] transition-colors hover:bg-[#f1ecdf]"
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          <span>{content.productDetail.enquireFormCta}</span>
        </Link>
      </div>
    </div>
  );
}
