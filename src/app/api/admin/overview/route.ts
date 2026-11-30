import { NextResponse } from 'next/server';
import { requirePortalRole } from '@/lib/auth';
import { dbQuery } from '@/lib/db';
import {
  getAdminAllowedHosts,
  getAllowedHosts,
  getClientIp,
  getRequestHost,
  type AllowedIpEntry,
  type BlockedIpEntry,
  type VisitorLogEntry,
} from '@/lib/security';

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
  let visitorLogs: VisitorLogEntry[] = [];
  let blockedIps: BlockedIpEntry[] = [];
  let allowedIps: AllowedIpEntry[] = [];
  let securityMeta: {
    currentIp: string;
    currentHost: string;
    allowedHosts: string[];
    adminAllowedHosts: string[];
  } | null = null;

  if (user.role === 'admin') {
    const [usersRes, logsRes, blockedRes, allowedRes] = await Promise.all([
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
      dbQuery<AllowedIpEntry>(
        `SELECT id, ip, label, created_at::text
         FROM portal_allowed_ips
         ORDER BY id DESC`,
      ),
    ]);
    users = usersRes.rows;
    visitorLogs = logsRes.rows;
    blockedIps = blockedRes.rows;
    allowedIps = allowedRes.rows;
    securityMeta = {
      currentIp: getClientIp(request.headers),
      currentHost: getRequestHost(request.headers),
      allowedHosts: getAllowedHosts(),
      adminAllowedHosts: getAdminAllowedHosts(),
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
      siteSettings: settingsRes.rows[0] ?? null,
      media: mediaRes.rows,
      users,
      visitorLogs,
      blockedIps,
      allowedIps,
      securityMeta,
    },
    { status: 200 },
  );
}
