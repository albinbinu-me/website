import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCustomerSession, isSecureRequest } from '@/lib/auth';
import {
  ANON_SESSION_COOKIE,
  getOrReadAnonSessionId,
  recordCustomerActivity,
} from '@/lib/customer-activity';

const activitySchema = z.object({
  eventType: z.enum(['product_view', 'search', 'add_to_cart', 'shortlist_add']),
  productSlug: z.string().trim().max(140).optional().default(''),
  categorySlug: z.string().trim().max(80).optional().default(''),
  searchQuery: z.string().trim().max(160).optional().default(''),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = activitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const customer = await getCustomerSession();
    let anonId = await getOrReadAnonSessionId();
    let needsCookie = false;
    if (!anonId) {
      anonId = crypto.randomBytes(12).toString('hex');
      needsCookie = true;
    }

    await recordCustomerActivity({
      customerId: customer?.id ?? null,
      anonSessionId: anonId,
      eventType: parsed.data.eventType,
      productSlug: parsed.data.productSlug,
      categorySlug: parsed.data.categorySlug,
      searchQuery: parsed.data.searchQuery,
      request,
    });

    const response = NextResponse.json({ ok: true });
    if (needsCookie) {
      response.cookies.set(ANON_SESSION_COOKIE, anonId, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isSecureRequest(request),
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    return response;
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
