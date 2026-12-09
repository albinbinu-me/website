import { dbQuery } from '@/lib/db';

export type VisitorEventType =
  'page_visit' | 'admin_access' | 'enquiry_request' | 'blocked_request';

export interface BlockedIpEntry {
  id: number;
  ip: string;
  reason: string;
  blocked_until: string;
  created_by: string;
  created_at: string;
}

export interface VisitorLogEntry {
  id: number;
  ip: string;
  host: string;
  method: string;
  path: string;
  event_type: string;
  status_code: number;
  user_agent: string;
  location: string;
  created_at: string;
}

interface SecurityCache {
  expiresAt: number;
  blockedIps: Map<string, string>;
}

declare global {
  var __modSecurityCache: SecurityCache | undefined;
}

const SECURITY_CACHE_TTL_MS = 10_000;
const blockedLogThrottleMap = new Map<string, number>();

export function normalizeIp(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return '';
  }
  const withoutMapped = trimmed.startsWith('::ffff:') ? trimmed.slice(7) : trimmed;
  if (withoutMapped === '::1') {
    return '127.0.0.1';
  }
  return withoutMapped.slice(0, 64);
}

export function getRequestHost(headers: Headers): string {
  const forwardedHost = headers.get('x-forwarded-host');
  const raw = forwardedHost?.split(',')[0]?.trim() || headers.get('host') || 'localhost';
  return raw.toLowerCase().split(':')[0] || 'localhost';
}

export function getClientIp(headers: Headers): string {
  const realIp = headers.get('x-real-ip');
  if (realIp) {
    const normalized = normalizeIp(realIp);
    if (normalized) {
      return normalized;
    }
  }
  const forwardedFor = headers.get('x-forwarded-for');
  if (forwardedFor) {
    const first = normalizeIp(forwardedFor.split(',')[0] ?? '');
    if (first) {
      return first;
    }
  }
  const cfIp = headers.get('cf-connecting-ip');
  if (cfIp) {
    const normalized = normalizeIp(cfIp);
    if (normalized) {
      return normalized;
    }
  }
  return '127.0.0.1';
}

export function getRequestLocation(headers: Headers): string {
  const city = headers.get('x-vercel-ip-city')?.trim();
  const country = headers.get('x-vercel-ip-country')?.trim();
  if (city && country) {
    return `${decodeURIComponent(city)}, ${country}`;
  }
  return country || '';
}

export function invalidateSecurityCache(): void {
  globalThis.__modSecurityCache = undefined;
}

export async function getSecuritySnapshot(): Promise<{
  blockedIps: Map<string, string>;
}> {
  const now = Date.now();
  const cached = globalThis.__modSecurityCache;
  if (cached && cached.expiresAt > now) {
    return { blockedIps: cached.blockedIps };
  }

  try {
    const blockedRes = await dbQuery<{ ip: string; reason: string }>(
      'SELECT ip, reason FROM portal_blocked_ips WHERE blocked_until > NOW()',
    );

    const blockedIps = new Map<string, string>();
    for (const row of blockedRes.rows) {
      blockedIps.set(normalizeIp(row.ip), row.reason);
    }

    globalThis.__modSecurityCache = {
      expiresAt: now + SECURITY_CACHE_TTL_MS,
      blockedIps,
    };

    return { blockedIps };
  } catch {
    const fallback = new Map<string, string>();
    globalThis.__modSecurityCache = {
      expiresAt: now + SECURITY_CACHE_TTL_MS,
      blockedIps: fallback,
    };
    return { blockedIps: fallback };
  }
}

export async function recordVisitorEvent(entry: {
  ip: string;
  host: string;
  method: string;
  path: string;
  eventType: VisitorEventType;
  statusCode: number;
  userAgent: string;
  location: string;
}): Promise<void> {
  try {
    if (entry.eventType === 'blocked_request') {
      const now = Date.now();
      const prev = blockedLogThrottleMap.get(entry.ip) ?? 0;
      if (now - prev < 15_000) {
        return;
      }
      blockedLogThrottleMap.set(entry.ip, now);
    }

    await dbQuery(
      `INSERT INTO portal_visitor_logs
         (ip, host, method, path, event_type, status_code, user_agent, location)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        entry.ip.slice(0, 64),
        entry.host.slice(0, 120),
        entry.method.slice(0, 12),
        entry.path.slice(0, 300),
        entry.eventType,
        entry.statusCode,
        entry.userAgent.slice(0, 220),
        entry.location.slice(0, 120),
      ],
    );
  } catch {
    // Logging should never break request handling
  }
}

export async function blockIpForMinutes(
  ip: string,
  minutes = 20,
  reason = 'Spam or unauthorized access attempt',
  createdBy = 'admin',
): Promise<BlockedIpEntry | null> {
  const cleanIp = normalizeIp(ip);
  if (!cleanIp) {
    return null;
  }
  const safeMinutes = Math.max(1, Math.min(1440, Math.round(minutes)));
  const res = await dbQuery<BlockedIpEntry>(
    `INSERT INTO portal_blocked_ips (ip, reason, blocked_until, created_by)
     VALUES ($1, $2, NOW() + ($3 || ' minutes')::interval, $4)
     ON CONFLICT (ip) DO UPDATE
     SET reason = EXCLUDED.reason,
         blocked_until = EXCLUDED.blocked_until,
         created_by = EXCLUDED.created_by,
         created_at = NOW()
     RETURNING id, ip, reason, blocked_until::text, created_by, created_at::text`,
    [cleanIp, reason.slice(0, 200), String(safeMinutes), createdBy.slice(0, 80)],
  );
  invalidateSecurityCache();
  return res.rows[0] ?? null;
}

export async function unblockIp(ip: string): Promise<void> {
  const cleanIp = normalizeIp(ip);
  if (!cleanIp) {
    return;
  }
  await dbQuery('DELETE FROM portal_blocked_ips WHERE ip = $1', [cleanIp]);
  invalidateSecurityCache();
}

/**
 * Records an admin security or authentication event into portal_visitor_logs.
 */
export async function logSecurityEvent(entry: Record<string, unknown>): Promise<void> {
  const ip = typeof entry.ip === 'string' && entry.ip ? entry.ip : '127.0.0.1';
  const host = typeof entry.host === 'string' && entry.host ? entry.host : 'localhost';
  const method = typeof entry.method === 'string' && entry.method ? entry.method : 'POST';
  const path = typeof entry.path === 'string' && entry.path ? entry.path : '/api/admin/auth/login';
  const statusCode = typeof entry.statusCode === 'number' ? entry.statusCode : 200;
  const userAgent =
    typeof entry.userAgent === 'string'
      ? entry.userAgent
      : typeof entry.detail === 'string'
        ? entry.detail
        : '';
  const location = typeof entry.location === 'string' ? entry.location : '';

  await recordVisitorEvent({
    ip,
    host,
    method,
    path,
    eventType: 'admin_access',
    statusCode,
    userAgent,
    location,
  });
}
