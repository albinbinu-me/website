import { dbQuery } from '@/lib/db';

export type VisitorEventType =
  'page_visit' | 'admin_blocked' | 'admin_access' | 'enquiry_request' | 'blocked_request';

export interface BlockedIpEntry {
  id: number;
  ip: string;
  reason: string;
  blocked_until: string;
  created_by: string;
  created_at: string;
}

export interface AllowedIpEntry {
  id: number;
  ip: string;
  label: string;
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
  allowedAdminIps: Set<string>;
}

declare global {
  var __modSecurityCache: SecurityCache | undefined;
}

const SECURITY_CACHE_TTL_MS = 10_000;
const probeBurstMap = new Map<string, { count: number; resetAt: number }>();
const blockedLogThrottleMap = new Map<string, number>();

export function parseHostRules(raw: string | undefined): string[] {
  if (!raw || raw.trim().length === 0) {
    return [];
  }
  return raw
    .split(',')
    .map(
      (entry) =>
        entry
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//, '')
          .split('/')[0]
          ?.split(':')[0] ?? '',
    )
    .filter(Boolean);
}

export function getAllowedHosts(): string[] {
  const configured = parseHostRules(process.env.ALLOWED_HOSTS);
  return configured.length > 0 ? configured : ['*'];
}

export function getAdminAllowedHosts(): string[] {
  const configured = parseHostRules(process.env.ADMIN_ALLOWED_HOSTS);
  return configured.length > 0 ? configured : ['localhost', '127.0.0.1'];
}

export function getEnvAdminAllowedIps(): string[] {
  const raw = process.env.ADMIN_ALLOWED_IPS;
  if (!raw) {
    return [];
  }
  return raw
    .split(',')
    .map((ip) => normalizeIp(ip))
    .filter(Boolean);
}

/**
 * Django-style host matcher: supports '*', exact host ('admin.mallofdecor.in'),
 * and wildcard subdomains ('.mallofdecor.in' or '*.vercel.app').
 */
export function matchesHostRule(requestHost: string, rules: string[]): boolean {
  const cleanHost = requestHost.trim().toLowerCase().split(':')[0] ?? '';
  if (!cleanHost) {
    return false;
  }

  for (const rule of rules) {
    if (rule === '*') {
      return true;
    }
    if (rule.startsWith('*.')) {
      const suffix = rule.slice(1); // '.example.com'
      if (cleanHost === rule.slice(2) || cleanHost.endsWith(suffix)) {
        return true;
      }
      continue;
    }
    if (rule.startsWith('.')) {
      if (cleanHost === rule.slice(1) || cleanHost.endsWith(rule)) {
        return true;
      }
      continue;
    }
    if (cleanHost === rule) {
      return true;
    }
  }
  return false;
}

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
  allowedAdminIps: Set<string>;
}> {
  const now = Date.now();
  const cached = globalThis.__modSecurityCache;
  if (cached && cached.expiresAt > now) {
    return { blockedIps: cached.blockedIps, allowedAdminIps: cached.allowedAdminIps };
  }

  const [blockedRes, allowedRes] = await Promise.all([
    dbQuery<{ ip: string; reason: string }>(
      'SELECT ip, reason FROM portal_blocked_ips WHERE blocked_until > NOW()',
    ),
    dbQuery<{ ip: string }>('SELECT ip FROM portal_allowed_ips'),
  ]);

  const blockedIps = new Map<string, string>();
  for (const row of blockedRes.rows) {
    blockedIps.set(normalizeIp(row.ip), row.reason);
  }

  const allowedAdminIps = new Set<string>(getEnvAdminAllowedIps());
  for (const row of allowedRes.rows) {
    const norm = normalizeIp(row.ip);
    if (norm) {
      allowedAdminIps.add(norm);
    }
  }

  globalThis.__modSecurityCache = {
    expiresAt: now + SECURITY_CACHE_TTL_MS,
    blockedIps,
    allowedAdminIps,
  };

  return { blockedIps, allowedAdminIps };
}

export function isAdminRequestPermitted(
  host: string,
  ip: string,
  allowedAdminIps: Set<string>,
): boolean {
  if (matchesHostRule(host, getAdminAllowedHosts())) {
    return true;
  }
  return allowedAdminIps.has(normalizeIp(ip));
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

export async function allowAdminIp(ip: string, label = ''): Promise<AllowedIpEntry | null> {
  const cleanIp = normalizeIp(ip);
  if (!cleanIp) {
    return null;
  }
  const res = await dbQuery<AllowedIpEntry>(
    `INSERT INTO portal_allowed_ips (ip, label)
     VALUES ($1, $2)
     ON CONFLICT (ip) DO UPDATE SET label = EXCLUDED.label
     RETURNING id, ip, label, created_at::text`,
    [cleanIp, label.slice(0, 100)],
  );
  invalidateSecurityCache();
  return res.rows[0] ?? null;
}

export async function removeAllowedAdminIp(ip: string): Promise<void> {
  const cleanIp = normalizeIp(ip);
  if (!cleanIp) {
    return;
  }
  await dbQuery('DELETE FROM portal_allowed_ips WHERE ip = $1', [cleanIp]);
  invalidateSecurityCache();
}

export async function trackAndAutoBlockSpam(
  ip: string,
  allowedAdminIps: Set<string>,
  bucket: 'admin_probe' | 'enquiry_spam',
  threshold = 8,
): Promise<boolean> {
  const cleanIp = normalizeIp(ip);
  if (!cleanIp || cleanIp === '127.0.0.1' || allowedAdminIps.has(cleanIp)) {
    return false;
  }

  const key = `${bucket}:${cleanIp}`;
  const now = Date.now();
  const entry = probeBurstMap.get(key);
  if (!entry || entry.resetAt < now) {
    probeBurstMap.set(key, { count: 1, resetAt: now + 120_000 });
    return false;
  }
  entry.count += 1;
  if (entry.count >= threshold) {
    await blockIpForMinutes(
      cleanIp,
      20,
      bucket === 'admin_probe'
        ? 'Automatic 20-min block: repeated /admin probes'
        : 'Automatic 20-min block: enquiry spam burst',
      'auto-guard',
    );
    probeBurstMap.delete(key);
    return true;
  }
  return false;
}
