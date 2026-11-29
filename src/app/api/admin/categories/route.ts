import { NextResponse } from 'next/server';
import { z } from 'zod';
import { revalidateStorefrontPaths } from '@/hooks/revalidate';
import { requirePortalRole } from '@/lib/auth';
import { dbQuery } from '@/lib/db';

const categorySchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2),
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().trim().optional().default(''),
  imageUrl: z.string().trim().optional().default(''),
  sortOrder: z.number().int().optional().default(0),
});

export async function POST(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const parsed = categorySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid category payload.' }, { status: 400 });
    }
    const c = parsed.data;
    const res = await dbQuery(
      `INSERT INTO portal_categories (name, slug, description, image_url, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [c.name, c.slug, c.description, c.imageUrl, c.sortOrder],
    );
    revalidateStorefrontPaths(['/', '/products']);
    return NextResponse.json({ category: res.rows[0] }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to create category.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PUT(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const parsed = categorySchema
      .extend({ id: z.number().int().positive() })
      .safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid category payload.' }, { status: 400 });
    }
    const c = parsed.data;
    const res = await dbQuery(
      `UPDATE portal_categories
       SET name = $1, slug = $2, description = $3, image_url = $4, sort_order = $5
       WHERE id = $6
       RETURNING *`,
      [c.name, c.slug, c.description, c.imageUrl, c.sortOrder, c.id],
    );
    revalidateStorefrontPaths(['/', '/products']);
    return NextResponse.json({ category: res.rows[0] }, { status: 200 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to update category.';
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
    return NextResponse.json({ error: 'Valid category id is required.' }, { status: 400 });
  }

  await dbQuery('DELETE FROM portal_categories WHERE id = $1', [id]);
  revalidateStorefrontPaths(['/', '/products']);
  return NextResponse.json({ ok: true }, { status: 200 });
}
