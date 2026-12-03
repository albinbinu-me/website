'use client';

import { useState } from 'react';
import { Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useCart, type CartItem } from '@/components/products/CartProvider';
import { content } from '@/content/site';

interface ProductAddToCartButtonProps {
  item: Omit<CartItem, 'quantity'>;
}

export function ProductAddToCartButton({ item }: ProductAddToCartButtonProps) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  function handleAdd() {
    addItem(item, quantity);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="inline-flex h-12 items-center rounded-full border border-[#d2d2d7] bg-[#f8f7f4] px-1">
        <button
          type="button"
          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          aria-label={content.cartDrawer.decreaseQtyLabel}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1d1d1f] hover:bg-white"
        >
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <span className="min-w-8 text-center text-sm font-semibold text-[#1d1d1f]">{quantity}</span>
        <button
          type="button"
          onClick={() => setQuantity((q) => Math.min(Math.max(1, item.maxStock), q + 1))}
          disabled={quantity >= item.maxStock}
          aria-label={content.cartDrawer.increaseQtyLabel}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1d1d1f] hover:bg-white disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        onClick={handleAdd}
        className="inline-flex h-12 min-w-[180px] flex-1 items-center justify-center gap-2 rounded-full bg-[#f5c518] px-6 text-sm font-bold text-[#1d1d1f] shadow-xs transition-colors hover:bg-[#e5b510]"
      >
        {justAdded ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : (
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
        )}
        <span>
          {justAdded ? content.productCard.addedToCartLabel : content.productCard.addToCartLabel}
        </span>
      </button>
    </div>
  );
}
