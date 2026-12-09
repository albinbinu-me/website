import { NextResponse } from 'next/server';
import { getCustomerSession } from '@/lib/auth';
import { getOrReadAnonSessionId } from '@/lib/customer-activity';
import { getPersonalizedRecommendations } from '@/lib/recommendations';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const excludeSlug = url.searchParams.get('excludeSlug')?.trim() || '';
  const categorySlug = url.searchParams.get('categorySlug')?.trim() || '';
  const rawLimit = Number(url.searchParams.get('limit') || '4');
  const limit = Number.isFinite(rawLimit) ? Math.min(12, Math.max(1, rawLimit)) : 4;

  const [customer, anonSessionId] = await Promise.all([
    getCustomerSession(),
    getOrReadAnonSessionId(),
  ]);

  const recommendations = await getPersonalizedRecommendations({
    customerId: customer?.id ?? null,
    anonSessionId,
    excludeSlug,
    categorySlug,
    limit,
  });

  return NextResponse.json({
    items: recommendations.map((rec) => ({
      reason: rec.reason,
      product: rec.product,
    })),
  });
}
