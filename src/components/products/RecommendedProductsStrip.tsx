'use client';

import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useCustomerAuth } from '@/components/auth/CustomerAuthProvider';
import { ProductCard } from '@/components/products/ProductCard';
import { content } from '@/content/site';
import type { ProductItem } from '@/data/sample-catalog';

export interface RecommendationEntry {
  product: ProductItem;
  reason: string;
}

interface RecommendedProductsStripProps {
  excludeSlug?: string;
  categorySlug?: string;
  limit?: number;
  initialItems: RecommendationEntry[];
  heading?: string;
}

const EYEBROW_LABEL = 'Curated For Your Space';

export function RecommendedProductsStrip({
  excludeSlug,
  categorySlug,
  limit = 4,
  initialItems,
  heading = content.productDetail.recommendedHeading,
}: RecommendedProductsStripProps) {
  const { customer } = useCustomerAuth();
  const [items, setItems] = useState<RecommendationEntry[]>(initialItems);

  useEffect(() => {
    const params = new URLSearchParams();
    if (excludeSlug) {
      params.set('excludeSlug', excludeSlug);
    }
    if (categorySlug) {
      params.set('categorySlug', categorySlug);
    }
    params.set('limit', String(limit));

    let active = true;
    fetch(`/api/recommendations?${params.toString()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: RecommendationEntry[] } | null) => {
        if (active && data?.items && data.items.length > 0) {
          setItems(data.items);
        }
      })
      .catch(() => {
        // Retain SSR initialItems silently
      });

    return () => {
      active = false;
    };
  }, [categorySlug, customer?.id, excludeSlug, limit]);

  if (items.length === 0) {
    return null;
  }

  return (
    <section className="mt-14 border-t border-[#eae5d9] pt-12">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#a44a1d]">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{EYEBROW_LABEL}</span>
      </div>
      <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#1e1b16] sm:text-3xl">
        {heading}
      </h2>

      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((entry) => (
          <div key={entry.product.id} className="space-y-2">
            <ProductCard product={entry.product} variant="home" />
            {entry.reason ? (
              <p className="px-1 text-[11px] font-medium text-[#6b655b]">{entry.reason}</p>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
