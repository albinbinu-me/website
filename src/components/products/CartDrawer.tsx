'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '@/components/products/CartProvider';
import { content } from '@/content/site';
import { formatInrPrice } from '@/lib/whatsapp';

const VIEW_FULL_CART_LABEL = 'View full cart';

export function CartDrawer() {
  const { items, subtotalInr, drawerOpen, closeDrawer, updateQuantity, removeItem, clearCart } =
    useCart();

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeDrawer();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1e1b16]/45 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={content.cartDrawer.title}
        className="flex h-full w-full max-w-md flex-col bg-[#f7f4ec] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#eae5d9] bg-white px-5 py-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1e1b16]">
              {content.cartDrawer.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#6b655b]">{content.cartDrawer.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label={content.cartDrawer.closeLabel}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#eae5d9] text-[#1e1b16] transition-colors hover:bg-[#f1ecdf]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#efe9db] text-[#a44a1d]">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-4 font-serif text-lg font-semibold text-[#1e1b16]">
                {content.cartDrawer.emptyTitle}
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#6b655b]">
                {content.cartDrawer.emptyDescription}
              </p>
              <Link
                href="/products"
                onClick={closeDrawer}
                className="mt-5 inline-flex h-10 items-center rounded-full bg-[#1e1b16] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#a44a1d]"
              >
                {content.cartDrawer.browseCta}
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const lineTotal = item.price * item.quantity;
                const unitPriceText = formatInrPrice(item.price);
                return (
                  <div
                    key={item.slug}
                    className="flex items-start gap-3 rounded-2xl border border-[#eae5d9] bg-white p-3"
                  >
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={closeDrawer}
                      className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#eae5d9] bg-[#f1ecdf]"
                    >
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-[#6b655b]">{item.categoryName}</p>
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={closeDrawer}
                        className="line-clamp-1 text-sm font-semibold text-[#1e1b16] hover:text-[#a44a1d]"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-[#6b655b]">{unitPriceText}</p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-full border border-[#eae5d9] bg-[#f7f4ec]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.slug, item.quantity - 1)}
                            aria-label={content.cartDrawer.decreaseQtyLabel}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#1e1b16] hover:bg-white"
                          >
                            <Minus className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <span className="min-w-7 text-center text-xs font-semibold tabular-nums text-[#1e1b16]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.slug, item.quantity + 1)}
                            disabled={item.quantity >= item.maxStock}
                            aria-label={content.cartDrawer.increaseQtyLabel}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#1e1b16] hover:bg-white disabled:opacity-40"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                        <span className="text-xs font-bold tabular-nums text-[#1e1b16]">
                          {formatInrPrice(lineTotal)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.slug)}
                      aria-label={content.cartDrawer.removeLabel}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#6b655b] hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {items.length > 0 ? (
          <div className="space-y-3 border-t border-[#eae5d9] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6b655b]">
                {content.cartDrawer.subtotalLabel}
              </span>
              <span className="text-lg font-bold tabular-nums text-[#1e1b16]">
                {formatInrPrice(subtotalInr)}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#6b655b]">
              {content.cartDrawer.shippingHint}
            </p>
            <Link
              href="/checkout"
              onClick={closeDrawer}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#a44a1d] px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#8d3e17]"
            >
              <span>{content.cartDrawer.checkoutCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="inline-flex h-9 items-center justify-center rounded-full border border-[#eae5d9] bg-[#f7f4ec] text-xs font-semibold text-[#1e1b16] hover:bg-[#efe9db]"
              >
                {VIEW_FULL_CART_LABEL}
              </Link>
              <button
                type="button"
                onClick={clearCart}
                className="inline-flex h-9 items-center justify-center rounded-full border border-[#eae5d9] bg-white text-xs font-semibold text-[#6b655b] hover:text-[#1e1b16]"
              >
                {content.cartDrawer.clearAllLabel}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
