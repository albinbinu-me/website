import { NextResponse } from 'next/server';
import { z } from 'zod';
import { revalidateStorefrontPaths } from '@/hooks/revalidate';
import { requirePortalRole } from '@/lib/auth';
import { dbQuery } from '@/lib/db';

const offerSchema = z.object({
  id: z.number().int().positive().optional(),
  title: z.string().trim().min(2),
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(/^[a-z0-9-]+$/),
  subtitle: z.string().trim().optional().default(''),
  badge: z.string().trim().optional().default(''),
  desktopBanner: z.string().trim().optional().default(''),
  mobileBanner: z.string().trim().optional().default(''),
  startDate: z.string().trim().min(4),
  endDate: z.string().trim().min(4),
  linkedProductSlugs: z.array(z.string().trim()).optional().default([]),
  ctaLabel: z.string().trim().min(1),
  ctaLink: z.string().trim().min(1),
});

export async function POST(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const parsed = offerSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid offer payload.' }, { status: 400 });
    }
    const o = parsed.data;
    const res = await dbQuery(
      `INSERT INTO portal_offers
         (title, slug, subtitle, badge, desktop_banner, mobile_banner, start_date, end_date, linked_product_slugs_json, cta_label, cta_link)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11)
       RETURNING *`,
      [
        o.title,
        o.slug,
        o.subtitle,
        o.badge,
        o.desktopBanner,
        o.mobileBanner,
        new Date(o.startDate).toISOString(),
        new Date(o.endDate).toISOString(),
        JSON.stringify(o.linkedProductSlugs),
        o.ctaLabel,
        o.ctaLink,
      ],
    );
    revalidateStorefrontPaths(['/', '/offers', `/offers/${o.slug}`]);
    return NextResponse.json({ offer: res.rows[0] }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to create offer.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PUT(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const parsed = offerSchema
      .extend({ id: z.number().int().positive() })
      .safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid offer payload.' }, { status: 400 });
    }
    const o = parsed.data;
    const res = await dbQuery(
      `UPDATE portal_offers
       SET title = $1,
           slug = $2,
           subtitle = $3,
           badge = $4,
           desktop_banner = $5,
           mobile_banner = $6,
           start_date = $7,
           end_date = $8,
           linked_product_slugs_json = $9::jsonb,
           cta_label = $10,
           cta_link = $11
       WHERE id = $12
       RETURNING *`,
      [
        o.title,
        o.slug,
        o.subtitle,
        o.badge,
        o.desktopBanner,
        o.mobileBanner,
        new Date(o.startDate).toISOString(),
        new Date(o.endDate).toISOString(),
        JSON.stringify(o.linkedProductSlugs),
        o.ctaLabel,
        o.ctaLink,
        o.id,
      ],
    );
    revalidateStorefrontPaths(['/', '/offers', `/offers/${o.slug}`]);
    return NextResponse.json({ offer: res.rows[0] }, { status: 200 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to update offer.';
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
    return NextResponse.json({ error: 'Valid offer id is required.' }, { status: 400 });
  }

  await dbQuery('DELETE FROM portal_offers WHERE id = $1', [id]);
  revalidateStorefrontPaths(['/', '/offers']);
  return NextResponse.json({ ok: true }, { status: 200 });
}
