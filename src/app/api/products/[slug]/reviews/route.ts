import { NextResponse } from 'next/server';
import { z } from 'zod';
import { revalidateStorefrontPaths } from '@/hooks/revalidate';
import { invalidateAdminCache } from '@/lib/admin-cache';
import { getCustomerSession } from '@/lib/auth';
import { recordCustomerActivity } from '@/lib/customer-activity';
import { dbQuery } from '@/lib/db';

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(''),
  comment: z.string().trim().min(8, 'Review comment must be at least 8 characters.').max(1200),
});

interface ReviewDbRow {
  id: number;
  customer_id: number;
  customer_name: string;
  rating: number;
  title: string;
  comment: string;
  verified_purchase: boolean;
  created_at: string;
}

async function hasCustomerOrderedProduct(
  customerId: number,
  productSlug: string,
): Promise<boolean> {
  const res = await dbQuery<{ ok: number }>(
    `SELECT 1 AS ok
     FROM portal_orders o
     INNER JOIN portal_order_items oi ON oi.order_id = o.id
     WHERE o.customer_id = $1
       AND oi.product_slug = $2
       AND o.order_status <> 'cancelled'
     LIMIT 1`,
    [customerId, productSlug],
  );
  return res.rows.length > 0;
}

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  if (!slug) {
    return NextResponse.json({ error: 'Product slug is required.' }, { status: 400 });
  }

  const [customer, reviewsRes] = await Promise.all([
    getCustomerSession(),
    dbQuery<ReviewDbRow>(
      `SELECT id, customer_id, customer_name, rating, title, comment,
              verified_purchase, created_at::text
       FROM portal_product_reviews
       WHERE product_slug = $1 AND status = 'published'
       ORDER BY created_at DESC
       LIMIT 100`,
      [slug],
    ),
  ]);

  const rows = reviewsRes.rows;
  const totalReviews = rows.length;
  const counts: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let ratingSum = 0;

  for (const r of rows) {
    const clamped = Math.min(5, Math.max(1, r.rating)) as 1 | 2 | 3 | 4 | 5;
    counts[clamped] += 1;
    ratingSum += clamped;
  }

  const averageRating = totalReviews > 0 ? Number((ratingSum / totalReviews).toFixed(1)) : 0;
  const myRow = customer ? (rows.find((r) => r.customer_id === customer.id) ?? null) : null;
  const verifiedPurchase = customer ? await hasCustomerOrderedProduct(customer.id, slug) : false;

  return NextResponse.json({
    averageRating,
    totalReviews,
    breakdown: counts,
    verifiedPurchase,
    myReview: myRow
      ? {
          id: myRow.id,
          rating: myRow.rating,
          title: myRow.title,
          comment: myRow.comment,
          verifiedPurchase: myRow.verified_purchase,
          createdAt: myRow.created_at,
        }
      : null,
    reviews: rows.map((r) => ({
      id: r.id,
      customerName: r.customer_name,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      verifiedPurchase: r.verified_purchase,
      isMine: Boolean(customer && r.customer_id === customer.id),
      createdAt: r.created_at,
    })),
  });
}

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const customer = await getCustomerSession();
  if (!customer) {
    return NextResponse.json(
      { error: 'Please sign in before posting a product review.' },
      { status: 401 },
    );
  }

  const { slug } = await context.params;
  if (!slug) {
    return NextResponse.json({ error: 'Product slug is required.' }, { status: 400 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid review submission.' },
        { status: 400 },
      );
    }

    const productRes = await dbQuery<{ id: number; category_slug: string }>(
      'SELECT id, category_slug FROM portal_products WHERE slug = $1 LIMIT 1',
      [slug],
    );
    const productId = productRes.rows[0]?.id ?? null;
    const categorySlug = productRes.rows[0]?.category_slug ?? '';
    const verifiedPurchase = await hasCustomerOrderedProduct(customer.id, slug);
    const displayName = customer.name?.trim() || 'Mall of Decor Customer';

    await dbQuery(
      `INSERT INTO portal_product_reviews (
         product_id, product_slug, customer_id, customer_name,
         rating, title, comment, verified_purchase, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'published')
       ON CONFLICT (product_slug, customer_id) DO UPDATE SET
         customer_name = EXCLUDED.customer_name,
         rating = EXCLUDED.rating,
         title = EXCLUDED.title,
         comment = EXCLUDED.comment,
         verified_purchase = EXCLUDED.verified_purchase,
         status = 'published',
         updated_at = NOW()`,
      [
        productId,
        slug,
        customer.id,
        displayName,
        parsed.data.rating,
        parsed.data.title,
        parsed.data.comment,
        verifiedPurchase,
      ],
    );

    await recordCustomerActivity({
      customerId: customer.id,
      eventType: 'review_post',
      productSlug: slug,
      categorySlug,
      meta: { rating: parsed.data.rating, title: parsed.data.title },
      request,
    });

    invalidateAdminCache();
    revalidateStorefrontPaths(['/products', `/products/${slug}`]);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to publish review right now. Please try again.' },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const customer = await getCustomerSession();
  if (!customer) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const { slug } = await context.params;
  await dbQuery('DELETE FROM portal_product_reviews WHERE product_slug = $1 AND customer_id = $2', [
    slug,
    customer.id,
  ]);
  invalidateAdminCache();
  revalidateStorefrontPaths(['/products', `/products/${slug}`]);
  return NextResponse.json({ ok: true });
}
