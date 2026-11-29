import { NextResponse } from 'next/server';
import { z } from 'zod';
import { revalidateStorefrontPaths } from '@/hooks/revalidate';
import { requirePortalRole } from '@/lib/auth';
import { dbQuery } from '@/lib/db';

const showroomSchema = z.object({
  name: z.string().trim().min(2),
  address: z.string().trim().min(3),
  phone: z.string().trim().min(4),
  whatsappDigits: z.string().trim().optional().default(''),
  hours: z.string().trim().min(2),
  mapLink: z.string().trim().min(4),
});

export async function PUT(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const parsed = showroomSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid showroom details.' }, { status: 400 });
  }

  const s = parsed.data;
  const existing = await dbQuery<{ id: number }>(
    'SELECT id FROM portal_showrooms WHERE is_primary = TRUE ORDER BY id ASC LIMIT 1',
  );

  if (existing.rows[0]) {
    await dbQuery(
      `UPDATE portal_showrooms
       SET name = $1, address = $2, phone = $3, whatsapp_digits = $4, hours = $5, map_link = $6, updated_at = NOW()
       WHERE id = $7`,
      [s.name, s.address, s.phone, s.whatsappDigits, s.hours, s.mapLink, existing.rows[0].id],
    );
  } else {
    await dbQuery(
      `INSERT INTO portal_showrooms (name, address, phone, whatsapp_digits, hours, map_link, is_primary)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE)`,
      [s.name, s.address, s.phone, s.whatsappDigits, s.hours, s.mapLink],
    );
  }

  revalidateStorefrontPaths(['/', '/about', '/contact']);
  return NextResponse.json({ ok: true }, { status: 200 });
}
