'use client';

export type TrackableEventType = 'product_view' | 'search' | 'add_to_cart' | 'shortlist_add';

export function trackCustomerEvent(payload: {
  eventType: TrackableEventType;
  productSlug?: string;
  categorySlug?: string;
  searchQuery?: string;
}): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    void fetch('/api/activity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // Analytics/activity tracking is best-effort only
  }
}
