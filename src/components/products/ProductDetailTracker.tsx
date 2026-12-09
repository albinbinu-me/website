'use client';

import { useEffect } from 'react';
import { trackCustomerEvent } from '@/lib/track-activity';

interface ProductDetailTrackerProps {
  productSlug: string;
  categorySlug: string;
}

export function ProductDetailTracker({ productSlug, categorySlug }: ProductDetailTrackerProps) {
  useEffect(() => {
    trackCustomerEvent({
      eventType: 'product_view',
      productSlug,
      categorySlug,
    });
  }, [categorySlug, productSlug]);

  return null;
}
