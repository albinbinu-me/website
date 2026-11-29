import { NextResponse } from 'next/server';
import { requirePortalRole } from '@/lib/auth';
import { dbQuery } from '@/lib/db';

export async function GET() {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [
    productsRes,
    categoriesRes,
    brandsRes,
    offersRes,
    showroomsRes,
    enquiriesRes,
    settingsRes,
    mediaRes,
  ] = await Promise.all([
    dbQuery('SELECT * FROM portal_products ORDER BY featured DESC, id DESC'),
    dbQuery('SELECT * FROM portal_categories ORDER BY sort_order ASC, id ASC'),
    dbQuery('SELECT * FROM portal_brands ORDER BY sort_order ASC, id ASC'),
    dbQuery('SELECT * FROM portal_offers ORDER BY end_date DESC, id DESC'),
    dbQuery('SELECT * FROM portal_showrooms ORDER BY id ASC LIMIT 1'),
    dbQuery('SELECT * FROM portal_enquiries ORDER BY created_at DESC LIMIT 200'),
    dbQuery('SELECT * FROM portal_site_settings WHERE id = 1 LIMIT 1'),
    dbQuery(
      'SELECT id, filename, url, alt, created_at FROM portal_media ORDER BY id DESC LIMIT 200',
    ),
  ]);

  let users: Array<{ id: number; name: string; email: string; role: string; created_at: string }> =
    [];
  if (user.role === 'admin') {
    const usersRes = await dbQuery<{
      id: number;
      name: string;
      email: string;
      role: string;
      created_at: string;
    }>('SELECT id, name, email, role, created_at FROM portal_users ORDER BY id ASC');
    users = usersRes.rows;
  }

  return NextResponse.json(
    {
      user,
      products: productsRes.rows,
      categories: categoriesRes.rows,
      brands: brandsRes.rows,
      offers: offersRes.rows,
      showroom: showroomsRes.rows[0] ?? null,
      enquiries: enquiriesRes.rows,
      siteSettings: settingsRes.rows[0] ?? null,
      media: mediaRes.rows,
      users,
    },
    { status: 200 },
  );
}
