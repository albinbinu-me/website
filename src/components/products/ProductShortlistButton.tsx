'use client';

import { Heart } from 'lucide-react';
import { content } from '@/content/site';
import { useShortlist, type ShortlistItem } from '@/components/products/ShortlistProvider';

interface ProductShortlistButtonProps {
  item: ShortlistItem;
}

export function ProductShortlistButton({ item }: ProductShortlistButtonProps) {
  const { isSaved, toggleItem } = useShortlist();
  const saved = isSaved(item.slug);
  const label = saved
    ? content.productCard.removeFromShortlistLabel
    : content.productCard.addToShortlistLabel;

  return (
    <button
      type="button"
      onClick={() => toggleItem(item)}
      aria-pressed={saved}
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors ${
        saved
          ? 'border-[#dc2626]/30 bg-[#fef2f2] text-[#dc2626] hover:bg-[#fee2e2]'
          : 'border-[#d2d2d7] bg-white text-[#1d1d1f] hover:bg-[#f5f5f7]'
      }`}
    >
      <Heart className={`h-4 w-4 ${saved ? 'fill-[#dc2626]' : ''}`} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
