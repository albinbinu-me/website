'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect } from 'react';
import { Heart, MessageCircle, Trash2, X } from 'lucide-react';
import { useShortlist } from '@/components/products/ShortlistProvider';
import { content } from '@/content/site';
import { buildShortlistWhatsAppUrl, formatInrPrice } from '@/lib/whatsapp';

export function ShortlistDrawer() {
  const { items, drawerOpen, closeDrawer, removeItem, clearAll } = useShortlist();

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

  const whatsappAllUrl = items.length > 0 ? buildShortlistWhatsAppUrl(items) : '#';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={content.shortlistDrawer.title}
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#e8e8ed] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#1d1d1f]">
              {content.shortlistDrawer.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#6e6e73]">{content.shortlistDrawer.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label={content.shortlistDrawer.closeLabel}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#d2d2d7] text-[#1d1d1f] hover:bg-[#f5f5f7]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f5f5f7] text-[#9a7b16]">
                <Heart className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-sm font-semibold text-[#1d1d1f]">
                {content.shortlistDrawer.emptyTitle}
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#6e6e73]">
                {content.shortlistDrawer.emptyDescription}
              </p>
              <Link
                href="/products"
                onClick={closeDrawer}
                className="mt-5 inline-flex h-10 items-center rounded-full bg-[#1d1d1f] px-5 text-xs font-semibold text-white"
              >
                {content.shortlistDrawer.browseCta}
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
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
                    <p className="mt-0.5 text-xs font-semibold text-[#1d1d1f]">
                      {typeof item.price === 'number'
                        ? formatInrPrice(item.price)
                        : content.productCard.enquireForPrice}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.slug)}
                    aria-label={content.shortlistDrawer.removeLabel}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#6e6e73] hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 ? (
          <div className="space-y-2.5 border-t border-[#e8e8ed] bg-[#f5f5f7] p-5">
            <a
              href={whatsappAllUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#15803d] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{content.shortlistDrawer.sendWhatsappCta}</span>
            </a>
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex h-9 w-full items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-xs font-semibold text-[#6e6e73] hover:text-[#1d1d1f]"
            >
              {content.shortlistDrawer.clearAllLabel}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
