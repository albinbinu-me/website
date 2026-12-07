'use client';

import { useEffect } from 'react';
import { useCart } from '@/components/products/CartProvider';

export function ClearCartOnPaid({ active }: { active: boolean }) {
  const { clearCart } = useCart();

  useEffect(() => {
    if (active) {
      clearCart();
    }
  }, [active, clearCart]);

  return null;
}
