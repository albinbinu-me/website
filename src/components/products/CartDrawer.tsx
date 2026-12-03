'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '@/components/products/CartProvider';
import { content } from '@/content/site';
import { formatInrPrice } from '@/lib/whatsapp';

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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={content.cartDrawer.title}
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#e8e8ed] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#1d1d1f]">{content.cartDrawer.title}</h2>
            <p className="mt-0.5 text-xs text-[#6e6e73]">{content.cartDrawer.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label={content.cartDrawer.closeLabel}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#d2d2d7] text-[#1d1d1f] hover:bg-[#f5f5f7]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#faf6ee] text-[#9a7b16]">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-sm font-semibold text-[#1d1d1f]">
                {content.cartDrawer.emptyTitle}
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#6e6e73]">
                {content.cartDrawer.emptyDescription}
              </p>
              <Link
                href="/products"
                onClick={closeDrawer}
                className="mt-5 inline-flex h-10 items-center rounded-full bg-[#1d1d1f] px-5 text-xs font-semibold text-white"
              >
                {content.cartDrawer.browseCta}
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const lineTotal = item.price * item.quantity;
                return (
                  <div
                    key={item.slug}
                    className="flex items-center gap-3 rounded-2xl border border-[#e8e8ed] bg-[#fbfbfd] p-3"
                  >
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={closeDrawer}
                      className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#e8e8ed] bg-white"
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
                      <p className="text-[11px] font-medium text-[#6e6e73]">{item.categoryName}</p>
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={closeDrawer}
                        className="line-clamp-1 text-sm font-semibold text-[#1d1d1f] hover:text-[#9a7b16]"
                      >
                        {item.name}
                      </Link>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-lg border border-[#d6d3cb] bg-white">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.slug, item.quantity - 1)}
                            aria-label={content.cartDrawer.decreaseQtyLabel}
                            className="inline-flex h-7 w-7 items-center justify-center text-[#1d1d1f] hover:bg-[#f5f5f7]"
                          >
                            <Minus className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <span className="min-w-6 text-center text-xs font-semibold text-[#1d1d1f]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.slug, item.quantity + 1)}
                            disabled={item.quantity >= item.maxStock}
                            aria-label={content.cartDrawer.increaseQtyLabel}
                            className="inline-flex h-7 w-7 items-center justify-center text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-40"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                        <span className="text-xs font-bold text-[#1d1d1f]">
                          {formatInrPrice(lineTotal)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.slug)}
                      aria-label={content.cartDrawer.removeLabel}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#6e6e73] hover:bg-red-50 hover:text-red-600"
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
          <div className="space-y-3 border-t border-[#e8e8ed] bg-[#f8f7f4] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">
                {content.cartDrawer.subtotalLabel}
              </span>
              <span className="text-lg font-bold text-[#1d1d1f]">
                {formatInrPrice(subtotalInr)}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#6e6e73]">
              {content.cartDrawer.shippingHint}
            </p>
            <Link
              href="/checkout"
              onClick={closeDrawer}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#f5c518] px-5 text-xs font-bold text-[#111113] shadow-xs transition-colors hover:bg-[#e5b510]"
            >
              <span>{content.cartDrawer.checkoutCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={clearCart}
              className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-[#d2d2d7] bg-white text-xs font-semibold text-[#6e6e73] hover:text-[#1d1d1f]"
            >
              {content.cartDrawer.clearAllLabel}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
