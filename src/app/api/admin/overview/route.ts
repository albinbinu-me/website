import { NextResponse } from 'next/server';
import { requirePortalRole } from '@/lib/auth';
import { dbQuery } from '@/lib/db';
import { getClientIp, type BlockedIpEntry, type VisitorLogEntry } from '@/lib/security';

export async function GET(request: Request) {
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
    ordersRes,
    orderItemsRes,
    settingsRes,
    mediaRes,
  ] = await Promise.all([
    dbQuery('SELECT * FROM portal_products ORDER BY featured DESC, id DESC'),
    dbQuery('SELECT * FROM portal_categories ORDER BY sort_order ASC, id ASC'),
    dbQuery('SELECT * FROM portal_brands ORDER BY sort_order ASC, id ASC'),
    dbQuery('SELECT * FROM portal_offers ORDER BY end_date DESC, id DESC'),
    dbQuery('SELECT * FROM portal_showrooms ORDER BY id ASC LIMIT 1'),
    dbQuery('SELECT * FROM portal_enquiries ORDER BY created_at DESC LIMIT 200'),
    dbQuery<{ id: number } & Record<string, unknown>>(
      `SELECT id, order_number, customer_name, customer_phone, customer_email,
              address_line, city, state, pincode, notes,
              delivery_method, payment_method, payment_status, order_status,
              subtotal_inr, shipping_inr, total_inr, created_at::text
       FROM portal_orders
       ORDER BY created_at DESC
       LIMIT 150`,
    ),
    dbQuery<{
      order_id: number;
      product_slug: string;
      product_name: string;
      unit_price_inr: number;
      quantity: number;
      line_total_inr: number;
    }>(
      `SELECT order_id, product_slug, product_name, unit_price_inr, quantity, line_total_inr
       FROM portal_order_items
       ORDER BY id ASC`,
    ),
    dbQuery('SELECT * FROM portal_site_settings WHERE id = 1 LIMIT 1'),
    dbQuery(
      'SELECT id, filename, url, alt, created_at FROM portal_media ORDER BY id DESC LIMIT 200',
    ),
  ]);

  const itemsByOrderId = new Map<number, typeof orderItemsRes.rows>();
  for (const item of orderItemsRes.rows) {
    const existing = itemsByOrderId.get(item.order_id);
    if (existing) {
      existing.push(item);
    } else {
      itemsByOrderId.set(item.order_id, [item]);
    }
  }

  const orders = ordersRes.rows.map((order) => ({
    ...order,
    items: itemsByOrderId.get(order.id) ?? [],
  }));

  let users: Array<{ id: number; name: string; email: string; role: string; created_at: string }> =
    [];
  let visitorLogs: VisitorLogEntry[] = [];
  let blockedIps: BlockedIpEntry[] = [];
  let securityMeta: { currentIp: string } | null = null;

  if (user.role === 'admin') {
    const [usersRes, logsRes, blockedRes] = await Promise.all([
      dbQuery<{
        id: number;
        name: string;
        email: string;
        role: string;
        created_at: string;
      }>('SELECT id, name, email, role, created_at FROM portal_users ORDER BY id ASC'),
      dbQuery<VisitorLogEntry>(
        `SELECT id, ip, host, method, path, event_type, status_code, user_agent, location, created_at::text
         FROM portal_visitor_logs
         ORDER BY created_at DESC
         LIMIT 200`,
      ),
      dbQuery<BlockedIpEntry>(
        `SELECT id, ip, reason, blocked_until::text, created_by, created_at::text
         FROM portal_blocked_ips
         WHERE blocked_until > NOW()
         ORDER BY blocked_until DESC`,
      ),
    ]);
    users = usersRes.rows;
    visitorLogs = logsRes.rows;
    blockedIps = blockedRes.rows;
    securityMeta = {
      currentIp: getClientIp(request.headers),
    };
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
      orders,
      siteSettings: settingsRes.rows[0] ?? null,
      media: mediaRes.rows,
      users,
      visitorLogs,
      blockedIps,
      securityMeta,
    },
    { status: 200 },
  );
}
