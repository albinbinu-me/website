import { NextResponse } from 'next/server';
import { content } from '@/content/site';
import type { ProductItem } from '@/data/sample-catalog';
import { getCachedAdminOverview, setCachedAdminOverview } from '@/lib/admin-cache';
import { clearSessionCookie, getAdminSessionStatus, isSecureRequest } from '@/lib/auth';
import { dbQuery } from '@/lib/db';
import { getPersonalizedRecommendations } from '@/lib/recommendations';
import { getClientIp, type BlockedIpEntry, type VisitorLogEntry } from '@/lib/security';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const isPoll = url.searchParams.get('poll') === '1';
  const forceFresh = url.searchParams.get('fresh') === '1';

  const status = await getAdminSessionStatus({ touchActivity: !isPoll });
  const user = status.user;
  if (!user) {
    const response = NextResponse.json(
      {
        error: status.timedOut ? 'Session locked after 10 minutes of inactivity.' : 'Unauthorized',
        code: status.timedOut ? 'SESSION_IDLE_TIMEOUT' : 'UNAUTHORIZED',
      },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    );
    if (status.timedOut) {
      clearSessionCookie(response, isSecureRequest(request));
    }
    return response;
  }

  const cacheKey = `${user.role}:${user.id}`;
  const cached = !forceFresh ? getCachedAdminOverview(cacheKey) : null;
  const ifNoneMatch = request.headers.get('if-none-match');
  if (cached && ifNoneMatch && ifNoneMatch === cached.etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: cached.etag,
        'Cache-Control': 'private, no-store',
        'X-Admin-Cache': 'HIT-304',
        'X-Idle-Remaining': String(status.idleRemainingSeconds),
      },
    });
  }

  if (cached) {
    return NextResponse.json(cached.data, {
      status: 200,
      headers: {
        ETag: cached.etag,
        'Cache-Control': 'private, no-store',
        'X-Admin-Cache': 'HIT',
        'X-Idle-Remaining': String(status.idleRemainingSeconds),
      },
    });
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
    customersRes,
    activitiesRes,
    reviewsRes,
    topSearchRes,
  ] = await Promise.all([
    dbQuery<{
      id: number;
      name: string;
      slug: string;
      category_slug: string;
      sub_category: string;
      brand_name: string;
      images_json: Array<{ url: string; alt: string }>;
      short_description: string;
      description: string;
      specs_json: Array<{ label: string; value: string }>;
      price: number | null;
      mrp: number | null;
      featured: boolean;
      status: 'available' | 'sold_out';
      stock_qty: number;
    }>('SELECT * FROM portal_products ORDER BY featured DESC, id DESC'),
    dbQuery<{ slug: string; name: string }>(
      'SELECT * FROM portal_categories ORDER BY sort_order ASC, id ASC',
    ),
    dbQuery('SELECT * FROM portal_brands ORDER BY sort_order ASC, id ASC'),
    dbQuery('SELECT * FROM portal_offers ORDER BY end_date DESC, id DESC'),
    dbQuery('SELECT * FROM portal_showrooms ORDER BY id ASC LIMIT 1'),
    dbQuery('SELECT * FROM portal_enquiries ORDER BY created_at DESC LIMIT 200'),
    dbQuery<{ id: number; customer_id: number | null } & Record<string, unknown>>(
      `SELECT id, order_number, customer_id, customer_name, customer_phone, customer_email,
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
    dbQuery<{
      id: number;
      name: string;
      email: string;
      phone: string;
      auth_provider: string;
      whatsapp_opt_in: boolean;
      default_city: string;
      last_login_at: string;
      created_at: string;
    }>(
      `SELECT id, name, email, phone, auth_provider, whatsapp_opt_in,
              default_city, last_login_at::text, created_at::text
       FROM portal_customers
       ORDER BY last_login_at DESC
       LIMIT 150`,
    ),
    dbQuery<{
      id: number;
      customer_id: number | null;
      customer_name: string | null;
      customer_email: string | null;
      customer_phone: string | null;
      anon_session_id: string;
      event_type: string;
      product_slug: string;
      category_slug: string;
      search_query: string;
      meta_json: Record<string, unknown>;
      ip: string;
      created_at: string;
    }>(
      `SELECT a.id, a.customer_id, c.name AS customer_name, c.email AS customer_email,
              c.phone AS customer_phone, a.anon_session_id, a.event_type,
              a.product_slug, a.category_slug, a.search_query, a.meta_json, a.ip,
              a.created_at::text
       FROM portal_customer_activities a
       LEFT JOIN portal_customers c ON c.id = a.customer_id
       ORDER BY a.created_at DESC
       LIMIT 200`,
    ),
    dbQuery<{
      id: number;
      product_slug: string;
      customer_id: number;
      customer_name: string;
      rating: number;
      title: string;
      comment: string;
      verified_purchase: boolean;
      status: 'published' | 'hidden';
      created_at: string;
    }>(
      `SELECT id, product_slug, customer_id, customer_name, rating, title,
              comment, verified_purchase, status, created_at::text
       FROM portal_product_reviews
       ORDER BY created_at DESC
       LIMIT 150`,
    ),
    dbQuery<{ search_query: string; search_count: number }>(
      `SELECT LOWER(TRIM(search_query)) AS search_query, COUNT(*)::int AS search_count
       FROM portal_customer_activities
       WHERE event_type = 'search' AND TRIM(search_query) <> ''
       GROUP BY LOWER(TRIM(search_query))
       ORDER BY search_count DESC
       LIMIT 20`,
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

  const categoryNameMap = new Map(categoriesRes.rows.map((c) => [c.slug, c.name]));
  const catalogProducts: ProductItem[] = productsRes.rows.map((row) => ({
    id: String(row.id),
    name: row.name,
    slug: row.slug,
    categorySlug: row.category_slug,
    categoryName: categoryNameMap.get(row.category_slug) ?? row.category_slug,
    subCategory: row.sub_category || undefined,
    brandName: row.brand_name || content.brand.name,
    images: Array.isArray(row.images_json) ? row.images_json : [],
    shortDescription: row.short_description,
    description: row.description,
    specs: Array.isArray(row.specs_json) ? row.specs_json : [],
    price: row.price ?? undefined,
    mrp: row.mrp ?? undefined,
    stockQty: typeof row.stock_qty === 'number' ? row.stock_qty : 15,
    featured: Boolean(row.featured),
    status: row.status,
  }));

  const orderCountByCustomer = new Map<number, number>();
  for (const ord of ordersRes.rows) {
    if (typeof ord.customer_id === 'number') {
      orderCountByCustomer.set(
        ord.customer_id,
        (orderCountByCustomer.get(ord.customer_id) ?? 0) + 1,
      );
    }
  }

  const reviewCountByCustomer = new Map<number, number>();
  for (const rev of reviewsRes.rows) {
    reviewCountByCustomer.set(
      rev.customer_id,
      (reviewCountByCustomer.get(rev.customer_id) ?? 0) + 1,
    );
  }

  const searchesByCustomer = new Map<number, string[]>();
  for (const act of activitiesRes.rows) {
    if (act.customer_id && act.search_query) {
      const list = searchesByCustomer.get(act.customer_id) ?? [];
      if (!list.includes(act.search_query) && list.length < 5) {
        list.push(act.search_query);
        searchesByCustomer.set(act.customer_id, list);
      }
    }
  }

  const customersWithInsights = await Promise.all(
    customersRes.rows.map(async (cust, idx) => {
      let recommendedProducts: Array<{ slug: string; name: string; reason: string }> = [];
      if (idx < 30) {
        const recs = await getPersonalizedRecommendations({
          customerId: cust.id,
          limit: 3,
          preloadedProducts: catalogProducts,
        });
        recommendedProducts = recs.map((r) => ({
          slug: r.product.slug,
          name: r.product.name,
          reason: r.reason,
        }));
      }
      return {
        ...cust,
        orders_count: orderCountByCustomer.get(cust.id) ?? 0,
        reviews_count: reviewCountByCustomer.get(cust.id) ?? 0,
        recent_searches: searchesByCustomer.get(cust.id) ?? [],
        recommended_products: recommendedProducts,
      };
    }),
  );

  let users: Array<{ id: number; name: string; email: string; role: string; created_at: string }> =
    [];
  let visitorLogs: VisitorLogEntry[] = [];
  let blockedIps: BlockedIpEntry[] = [];
  let securityMeta: {
    currentIp: string;
    idleTimeoutSeconds: number;
    activeSessionsCount: number;
  } | null = null;

  if (user.role === 'admin') {
    const [usersRes, logsRes, blockedRes, activeSessRes] = await Promise.all([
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
      dbQuery<{ cnt: number }>(
        `SELECT COUNT(*)::int AS cnt
         FROM portal_admin_sessions
         WHERE revoked_at IS NULL AND expires_at > NOW() AND last_active_at > NOW() - INTERVAL '10 minutes'`,
      ),
    ]);
    users = usersRes.rows;
    visitorLogs = logsRes.rows;
    blockedIps = blockedRes.rows;
    securityMeta = {
      currentIp: getClientIp(request.headers),
      idleTimeoutSeconds: 600,
      activeSessionsCount: activeSessRes.rows[0]?.cnt ?? 1,
    };
  }

  const payload = {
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
    customers: customersWithInsights,
    customerActivities: activitiesRes.rows,
    reviews: reviewsRes.rows,
    topSearches: topSearchRes.rows,
    users,
    visitorLogs,
    blockedIps,
    securityMeta,
  };

  const cachedEntry = setCachedAdminOverview(cacheKey, payload);
  return NextResponse.json(cachedEntry.data, {
    status: 200,
    headers: {
      ETag: cachedEntry.etag,
      'Cache-Control': 'private, no-store',
      'X-Admin-Cache': 'MISS',
      'X-Idle-Remaining': String(status.idleRemainingSeconds),
    },
  });
}
