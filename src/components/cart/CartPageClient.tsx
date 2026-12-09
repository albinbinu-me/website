'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, MessageCircle, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useCart } from '@/components/products/CartProvider';
import { content } from '@/content/site';
import { buildWhatsAppUrl, formatInrPrice } from '@/lib/whatsapp';

const PROMO_WHATSAPP_NOTE =
  'Code DECOR5 recorded — mention this when booking Showroom Pickup or Ordering on WhatsApp for eligible showroom savings.';
const PROMO_DEFAULT_NOTE =
  'Have a showroom or bundle code? Share it at Kottoli pickup or on WhatsApp for custom bundle pricing.';
const WHATSAPP_INTRO_LINE = 'Hello Mall of Decor! I would like to order these items from my cart:';
const UNIT_SUFFIX = 'each';

export function CartPageClient() {
  const { items, subtotalInr, itemCount, updateQuantity, removeItem } = useCart();
  const [couponInput, setCouponInput] = useState('');
  const [appliedCode, setAppliedCode] = useState('');
  const [couponFeedback, setCouponFeedback] = useState('');

  function handleApplyCoupon() {
    const cleaned = couponInput.trim().toUpperCase();
    if (!cleaned) {
      setCouponFeedback(PROMO_DEFAULT_NOTE);
      setAppliedCode('');
      return;
    }
    setAppliedCode(cleaned);
    if (cleaned === 'DECOR5') {
      setCouponFeedback(PROMO_WHATSAPP_NOTE);
    } else {
      setCouponFeedback(content.cartPage.couponInvalidNotice);
    }
  }

  const cartWhatsappUrl = buildWhatsAppUrl(
    [
      WHATSAPP_INTRO_LINE,
      ...items.map(
        (item, idx) =>
          `${idx + 1}. ${item.name} × ${item.quantity} (${formatInrPrice(item.price * item.quantity)})`,
      ),
      `Subtotal: ${formatInrPrice(subtotalInr)}`,
      ...(appliedCode ? [`Promo Code: ${appliedCode}`] : []),
    ].join('\n'),
  );

  const countLabel = `${itemCount} ${itemCount === 1 ? 'piece' : 'pieces'}`;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-[#eae5d9] bg-white px-6 py-16 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#efe9db] text-[#a44a1d]">
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-[#1e1b16]">
          {content.cartDrawer.emptyTitle}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#6b655b]">
          {content.cartDrawer.emptyDescription}
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-[#a44a1d] px-7 text-xs font-semibold text-white transition-colors hover:bg-[#8d3e17]"
        >
          {content.cartDrawer.browseCta}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#eae5d9] pb-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#1e1b16] sm:text-4xl">
            {content.cartPage.title}
          </h1>
          <p className="mt-1 text-sm text-[#6b655b]">{countLabel}</p>
        </div>

        <Link
          href="/products"
          className="text-sm font-semibold text-[#1e1b16] hover:text-[#a44a1d] hover:underline"
        >
          {content.cartPage.continueShoppingLabel}
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {items.map((item) => {
            const lineTotal = item.price * item.quantity;
            const unitText = `${formatInrPrice(item.price)} ${UNIT_SUFFIX}`;
            return (
              <article
                key={item.slug}
                className="flex flex-col gap-4 rounded-2xl border border-[#eae5d9] bg-white p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <Link
                  href={`/products/${item.slug}`}
                  className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-xl border border-[#eae5d9] bg-[#f1ecdf] sm:w-28"
                >
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    fill
                    sizes="120px"
                    className="object-cover"
                  />
                </Link>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#a44a1d]">
                      {item.categoryName}
                    </span>
                    <span className="rounded-full bg-[#343d32]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#343d32]">
                      {content.cartPage.inStockLabel}
                    </span>
                  </div>

                  <Link
                    href={`/products/${item.slug}`}
                    className="block font-serif text-lg font-semibold text-[#1e1b16] hover:text-[#a44a1d]"
                  >
                    {item.name}
                  </Link>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6b655b]">
                    <span>{unitText}</span>
                    {typeof item.mrp === 'number' && item.mrp > item.price ? (
                      <span className="line-through">{formatInrPrice(item.mrp)}</span>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <p className="text-base font-bold tabular-nums text-[#1e1b16]">
                    {formatInrPrice(lineTotal)}
                  </p>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex h-9 items-center rounded-full border border-[#eae5d9] bg-[#f7f4ec] px-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.slug, item.quantity - 1)}
                        aria-label={content.cartDrawer.decreaseQtyLabel}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#1e1b16] hover:bg-white"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="min-w-8 text-center text-xs font-semibold tabular-nums text-[#1e1b16]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.slug, item.quantity + 1)}
                        disabled={item.quantity >= item.maxStock}
                        aria-label={content.cartDrawer.increaseQtyLabel}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#1e1b16] hover:bg-white disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.slug)}
                      aria-label={content.cartDrawer.removeLabel}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#eae5d9] text-[#6b655b] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-28 space-y-5 rounded-2xl border border-[#eae5d9] bg-white p-6">
            <h2 className="font-serif text-xl font-semibold text-[#1e1b16]">
              {content.cartPage.summaryHeading}
            </h2>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6b655b]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(event) => setCouponInput(event.target.value)}
                  placeholder={content.cartPage.couponPlaceholder}
                  aria-label={content.cartPage.couponPlaceholder}
                  className="h-10 w-full rounded-full border border-[#eae5d9] bg-[#f7f4ec] pl-8 pr-3 text-xs font-medium uppercase text-[#1e1b16] placeholder:normal-case placeholder:text-[#6b655b]/80 focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#1e1b16] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#343d32]"
              >
                {content.cartPage.couponApplyLabel}
              </button>
            </div>

            {couponFeedback ? (
              <p className="rounded-xl bg-[#f1ecdf] px-3.5 py-2.5 text-xs leading-relaxed text-[#6b655b]">
                {couponFeedback}
              </p>
            ) : null}

            <dl className="space-y-2.5 border-t border-[#eae5d9] pt-4 text-sm">
              <div className="flex justify-between text-[#6b655b]">
                <dt>{content.cartPage.subtotalLabel}</dt>
                <dd className="font-medium tabular-nums text-[#1e1b16]">
                  {formatInrPrice(subtotalInr)}
                </dd>
              </div>
              <div className="flex justify-between text-[#6b655b]">
                <dt>{content.cartPage.deliveryKozhikodeLabel}</dt>
                <dd className="font-semibold text-[#343d32]">{content.cartPage.freeLabel}</dd>
              </div>
              <div className="flex justify-between border-t border-[#eae5d9] pt-3 text-base font-bold text-[#1e1b16]">
                <dt>{content.cartPage.totalLabel}</dt>
                <dd className="tabular-nums">{formatInrPrice(subtotalInr)}</dd>
              </div>
            </dl>

            <div className="space-y-2.5">
              <Link
                href="/checkout"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#a44a1d] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#8d3e17]"
              >
                <span>{content.cartPage.proceedCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <a
                href={cartWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#1e1b16] bg-white px-5 text-xs font-semibold text-[#1e1b16] transition-colors hover:bg-[#f1ecdf]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{content.cartPage.whatsappOrderCta}</span>
              </a>
            </div>

            <p className="text-center text-xs leading-relaxed text-[#6b655b]">
              {content.cartPage.outsideKozhikodeNote}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
