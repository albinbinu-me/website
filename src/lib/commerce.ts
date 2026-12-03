import type { ProductItem } from '@/data/sample-catalog';

export const QUOTE_ONLY_CATEGORY_SLUGS = new Set(['grass', 'drain-cell', 'wallpaper']);

export type DeliveryMethod = 'kozhikode_local' | 'india_courier' | 'showroom_pickup';
export type PaymentMethod = 'razorpay' | 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cod_pending';
export type OrderStatus =
  'pending' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';

export const PAN_INDIA_COURIER_FEE_INR = 149;

export function isQuoteOnlyCategory(categorySlug: string): boolean {
  return QUOTE_ONLY_CATEGORY_SLUGS.has(categorySlug);
}

export function isCartPurchasableProduct(
  product: Pick<ProductItem, 'categorySlug' | 'price' | 'status' | 'stockQty'>,
): boolean {
  if (isQuoteOnlyCategory(product.categorySlug)) {
    return false;
  }
  if (product.status !== 'available') {
    return false;
  }
  if (typeof product.price !== 'number' || product.price <= 0) {
    return false;
  }
  if (typeof product.stockQty === 'number' && product.stockQty <= 0) {
    return false;
  }
  return true;
}

export function isKozhikodeAddress(city: string, pincode: string): boolean {
  const normalizedCity = city.trim().toLowerCase();
  const normalizedPin = pincode.trim();
  if (normalizedCity.includes('kozhikode') || normalizedCity.includes('calicut')) {
    return true;
  }
  return /^673\d{3}$/.test(normalizedPin);
}

export function calculateShippingInr(
  deliveryMethod: DeliveryMethod,
  city: string,
  pincode: string,
): number {
  if (deliveryMethod === 'showroom_pickup') {
    return 0;
  }
  if (deliveryMethod === 'kozhikode_local') {
    return isKozhikodeAddress(city, pincode) ? 0 : PAN_INDIA_COURIER_FEE_INR;
  }
  return isKozhikodeAddress(city, pincode) ? 0 : PAN_INDIA_COURIER_FEE_INR;
}
