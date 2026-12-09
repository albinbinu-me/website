import { cookies } from 'next/headers';
import { invalidateAdminCache } from '@/lib/admin-cache';
import { dbQuery } from '@/lib/db';
import { getClientIp } from '@/lib/security';

export const ANON_SESSION_COOKIE = 'mod_anon_id';

export type CustomerActivityType =
  | 'signup'
  | 'login'
  | 'logout'
  | 'product_view'
  | 'search'
  | 'add_to_cart'
  | 'shortlist_add'
  | 'review_post'
  | 'order_placed';

/**
 * Extracts normalized last 10 Indian mobile digits for consistent phone matching.
 */
export function normalizeIndianPhoneDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  if (digits.length > 10) {
    return digits.slice(-10);
  }
  return digits;
}

/**
 * Formats 10-digit Indian phone numbers cleanly to E.164 (`+91XXXXXXXXXX`).
 */
export function formatIndianE164(rawPhone: string): string {
  const ten = normalizeIndianPhoneDigits(rawPhone);
  return ten.length === 10 ? `+91${ten}` : '';
}

export async function getOrReadAnonSessionId(): Promise<string> {
  try {
    const store = await cookies();
    return store.get(ANON_SESSION_COOKIE)?.value || '';
  } catch {
    return '';
  }
}

export async function recordCustomerActivity(params: {
  customerId?: number | null;
  anonSessionId?: string;
  eventType: CustomerActivityType;
  productSlug?: string;
  categorySlug?: string;
  searchQuery?: string;
  meta?: Record<string, unknown>;
  request?: Request;
}): Promise<void> {
  try {
    const ip = params.request ? getClientIp(params.request.headers) : '';
    const userAgent = params.request?.headers.get('user-agent')?.slice(0, 240) ?? '';
    const anonId = params.anonSessionId || (await getOrReadAnonSessionId());

    await dbQuery(
      `INSERT INTO portal_customer_activities (
         customer_id, anon_session_id, event_type,
         product_slug, category_slug, search_query, meta_json, ip, user_agent
       ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9)`,
      [
        params.customerId ?? null,
        anonId.slice(0, 80),
        params.eventType,
        (params.productSlug ?? '').slice(0, 140),
        (params.categorySlug ?? '').slice(0, 80),
        (params.searchQuery ?? '').slice(0, 160),
        JSON.stringify(params.meta ?? {}),
        ip,
        userAgent,
      ],
    );
    invalidateAdminCache();
  } catch {
    // Analytics/activity logging is strictly best-effort and never blocks customer flows
  }
}
