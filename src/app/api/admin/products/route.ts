import { NextResponse } from 'next/server';
import { z } from 'zod';
import { revalidateStorefrontPaths } from '@/hooks/revalidate';
import { requirePortalRole } from '@/lib/auth';
import { dbQuery } from '@/lib/db';

const productSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2),
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(/^[a-z0-9-]+$/),
  categorySlug: z.string().trim().min(1),
  brandName: z.string().trim().optional().default(''),
  images: z
    .array(
      z.object({
        url: z.string().trim().min(1),
        alt: z.string().trim().min(1),
      }),
    )
    .optional()
    .default([]),
  shortDescription: z.string().trim().min(3),
  description: z.string().trim().optional().default(''),
  specs: z
    .array(
      z.object({
        label: z.string().trim().min(1),
        value: z.string().trim().min(1),
      }),
    )
    .optional()
    .default([]),
  price: z.number().int().nonnegative().nullable().optional(),
  mrp: z.number().int().nonnegative().nullable().optional(),
  featured: z.boolean().optional().default(false),
  status: z.enum(['available', 'sold_out']).optional().default('available'),
});

export async function POST(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid product data.' }, { status: 400 });
    }

    const p = parsed.data;
    const res = await dbQuery(
      `INSERT INTO portal_products
         (name, slug, category_slug, brand_name, images_json, short_description, description, specs_json, price, mrp, featured, status)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8::jsonb, $9, $10, $11, $12)
       RETURNING *`,
      [
        p.name,
        p.slug,
        p.categorySlug,
        p.brandName,
        JSON.stringify(p.images),
        p.shortDescription,
        p.description || p.shortDescription,
        JSON.stringify(p.specs),
        p.price ?? null,
        p.mrp ?? null,
        p.featured,
        p.status,
      ],
    );

    revalidateStorefrontPaths(['/', '/products', '/offers', '/gallery', `/products/${p.slug}`]);
    return NextResponse.json({ product: res.rows[0] }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unable to create product.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PUT(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = productSchema.extend({ id: z.number().int().positive() }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid product data.' }, { status: 400 });
    }

    const p = parsed.data;
    const res = await dbQuery(
      `UPDATE portal_products
       SET name = $1,
           slug = $2,
           category_slug = $3,
           brand_name = $4,
           images_json = $5::jsonb,
           short_description = $6,
           description = $7,
           specs_json = $8::jsonb,
           price = $9,
           mrp = $10,
           featured = $11,
           status = $12,
           updated_at = NOW()
       WHERE id = $13
       RETURNING *`,
      [
        p.name,
        p.slug,
        p.categorySlug,
        p.brandName,
        JSON.stringify(p.images),
        p.shortDescription,
        p.description || p.shortDescription,
        JSON.stringify(p.specs),
        p.price ?? null,
        p.mrp ?? null,
        p.featured,
        p.status,
        p.id,
      ],
    );

    revalidateStorefrontPaths(['/', '/products', '/offers', '/gallery', `/products/${p.slug}`]);
    return NextResponse.json({ product: res.rows[0] }, { status: 200 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unable to update product.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Valid product id is required.' }, { status: 400 });
  }

  await dbQuery('DELETE FROM portal_products WHERE id = $1', [id]);
  revalidateStorefrontPaths(['/', '/products', '/offers', '/gallery']);
  return NextResponse.json({ ok: true }, { status: 200 });
}
