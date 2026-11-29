import { NextResponse } from 'next/server';
import { z } from 'zod';
import { revalidateStorefrontPaths } from '@/hooks/revalidate';
import { requirePortalRole } from '@/lib/auth';
import { dbQuery } from '@/lib/db';

const slideSchema = z.object({
  id: z.string().trim().min(1),
  eyebrow: z.string().trim().min(1),
  title: z.string().trim().min(2),
  subtitle: z.string().trim().min(2),
  ctaLabel: z.string().trim().min(1),
  ctaHref: z.string().trim().min(1),
  secondaryCtaLabel: z.string().trim().min(1),
  secondaryCtaHref: z.string().trim().min(1),
  desktopImage: z.string().trim().min(1),
  mobileImage: z.string().trim().min(1),
  imageAlt: z.string().trim().min(1),
  isPlaceholder: z.boolean().optional().default(false),
});

const settingsSchema = z.object({
  heroSlides: z.array(slideSchema).min(1),
  featuredTitle: z.string().trim().optional().default(''),
  featuredSubtitle: z.string().trim().optional().default(''),
});

export async function PUT(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const parsed = settingsSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid site settings data.' }, { status: 400 });
  }

  const d = parsed.data;
  await dbQuery(
    `INSERT INTO portal_site_settings (id, hero_slides_json, featured_title, featured_subtitle, updated_at)
     VALUES (1, $1::jsonb, $2, $3, NOW())
     ON CONFLICT (id) DO UPDATE
     SET hero_slides_json = $1::jsonb,
         featured_title = $2,
         featured_subtitle = $3,
         updated_at = NOW()`,
    [JSON.stringify(d.heroSlides), d.featuredTitle, d.featuredSubtitle],
  );

  revalidateStorefrontPaths(['/']);
  return NextResponse.json({ ok: true }, { status: 200 });
}
