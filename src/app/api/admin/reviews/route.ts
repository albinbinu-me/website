import { NextResponse } from 'next/server';
import { z } from 'zod';
import { revalidateStorefrontPaths } from '@/hooks/revalidate';
import { invalidateAdminCache } from '@/lib/admin-cache';
import { requirePortalRole } from '@/lib/auth';
import { dbQuery } from '@/lib/db';

const patchReviewSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(['published', 'hidden']),
});

export async function PATCH(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = patchReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid review update payload.' }, { status: 400 });
    }

    const res = await dbQuery<{ product_slug: string }>(
      `UPDATE portal_product_reviews
       SET status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING product_slug`,
      [parsed.data.status, parsed.data.id],
    );

    const slug = res.rows[0]?.product_slug;
    invalidateAdminCache();
    revalidateStorefrontPaths(slug ? ['/products', `/products/${slug}`] : ['/products']);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to update review.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Valid review id is required.' }, { status: 400 });
  }

  const res = await dbQuery<{ product_slug: string }>(
    'DELETE FROM portal_product_reviews WHERE id = $1 RETURNING product_slug',
    [id],
  );
  const slug = res.rows[0]?.product_slug;
  invalidateAdminCache();
  revalidateStorefrontPaths(slug ? ['/products', `/products/${slug}`] : ['/products']);
  return NextResponse.json({ ok: true });
}
