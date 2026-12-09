import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { decryptSessionPayload, encryptSessionPayload, sha256Hex } from '@/lib/crypto';
import { dbQuery } from '@/lib/db';

export type PortalRole = 'admin' | 'editor';

export interface PortalUser {
  id: number;
  name: string;
  email: string;
  role: PortalRole;
}

export interface CustomerAddressMeta {
  addressType?: 'Home' | 'Work' | 'Other';
  recipientName?: string;
  recipientPhone?: string;
  alternatePhone?: string;
  houseNo?: string;
  building?: string;
  floor?: string;
  street?: string;
  area?: string;
  landmark?: string;
  district?: string;
  liftAvailable?: string;
  vehicleAccess?: string;
  preferredTime?: string;
  deliveryInstructions?: string;
}

export interface PortalCustomer {
  id: number;
  firebaseUid: string;
  name: string;
  email: string;
  phone: string;
  phoneDigits: string;
  authProvider: string;
  whatsappOptIn: boolean;
  photoUrl: string;
  defaultAddressLine: string;
  defaultCity: string;
  defaultState: string;
  defaultPincode: string;
  defaultAddressMeta: CustomerAddressMeta;
}

interface SessionPayload {
  userId: number;
  email: string;
  role: PortalRole;
  sessionId: string;
  exp: number;
}

interface CustomerSessionPayload {
  customerId: number;
  firebaseUid: string;
  email: string;
  exp: number;
}

export const SESSION_COOKIE_NAME = 'mod_admin_session';
export const CUSTOMER_SESSION_COOKIE_NAME = 'mod_customer_session';
export const ADMIN_IDLE_TIMEOUT_SECONDS = 10 * 60; // Strict 10-minute inactivity auto-logout
const ADMIN_SESSION_MAX_SECONDS = 60 * 60 * 12; // 12h absolute cap
const CUSTOMER_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.PAYLOAD_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET (min 16 chars) must be set in production.');
  }
  return 'mall-of-decor-dev-session-secret-change-me';
}

export function createSessionToken(user: PortalUser, sessionId: string): string {
  const payload: SessionPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    sessionId,
    exp: Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_SECONDS,
  };
  return encryptSessionPayload(payload, getAuthSecret());
}

export async function createAdminSessionRecord(
  user: PortalUser,
  ip: string,
  userAgent: string,
): Promise<string> {
  const sessionId = crypto.randomBytes(24).toString('hex');
  const expiresAt = new Date(Date.now() + ADMIN_SESSION_MAX_SECONDS * 1000).toISOString();
  await dbQuery(
    `INSERT INTO portal_admin_sessions (session_id, user_id, ip_hash, user_agent, expires_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [sessionId, user.id, sha256Hex(ip || 'local'), userAgent.slice(0, 240), expiresAt],
  );
  return sessionId;
}

export function isSecureRequest(request: Request): boolean {
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) {
    return proto.split(',')[0]?.trim() === 'https';
  }
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return process.env.NODE_ENV === 'production';
  }
}

export function setSessionCookie(
  response: NextResponse,
  user: PortalUser,
  sessionId: string,
  secure = process.env.NODE_ENV === 'production',
): void {
  const token = createSessionToken(user, sessionId);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: ADMIN_SESSION_MAX_SECONDS,
  });
}

export function clearSessionCookie(
  response: NextResponse,
  secure = process.env.NODE_ENV === 'production',
): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: 0,
  });
}

export interface AdminSessionStatus {
  user: PortalUser | null;
  sessionId: string | null;
  idleRemainingSeconds: number;
  timedOut: boolean;
}

export async function getAdminSessionStatus(options?: {
  touchActivity?: boolean;
}): Promise<AdminSessionStatus> {
  const touchActivity = options?.touchActivity ?? true;
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return { user: null, sessionId: null, idleRemainingSeconds: 0, timedOut: false };
    }

    const decoded = decryptSessionPayload<SessionPayload>(token, getAuthSecret());
    if (!decoded || !decoded.sessionId || decoded.exp < Math.floor(Date.now() / 1000)) {
      return { user: null, sessionId: null, idleRemainingSeconds: 0, timedOut: false };
    }

    const res = await dbQuery<{
      id: number;
      name: string;
      email: string;
      role: PortalRole;
      last_active_at: string;
      expires_at: string;
      revoked_at: string | null;
    }>(
      `SELECT u.id, u.name, u.email, u.role,
              s.last_active_at::text, s.expires_at::text, s.revoked_at::text
       FROM portal_admin_sessions s
       INNER JOIN portal_users u ON u.id = s.user_id
       WHERE s.session_id = $1 AND s.user_id = $2
       LIMIT 1`,
      [decoded.sessionId, decoded.userId],
    );

    const row = res.rows[0];
    if (!row || row.revoked_at || new Date(row.expires_at).getTime() <= Date.now()) {
      return { user: null, sessionId: null, idleRemainingSeconds: 0, timedOut: false };
    }

    const lastActiveMs = new Date(row.last_active_at).getTime();
    const elapsedSeconds = Math.max(0, Math.floor((Date.now() - lastActiveMs) / 1000));
    if (elapsedSeconds >= ADMIN_IDLE_TIMEOUT_SECONDS) {
      await dbQuery('UPDATE portal_admin_sessions SET revoked_at = NOW() WHERE session_id = $1', [
        decoded.sessionId,
      ]);
      return { user: null, sessionId: null, idleRemainingSeconds: 0, timedOut: true };
    }

    if (touchActivity) {
      await dbQuery(
        'UPDATE portal_admin_sessions SET last_active_at = NOW() WHERE session_id = $1',
        [decoded.sessionId],
      );
    }

    return {
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
      },
      sessionId: decoded.sessionId,
      idleRemainingSeconds: touchActivity
        ? ADMIN_IDLE_TIMEOUT_SECONDS
        : Math.max(0, ADMIN_IDLE_TIMEOUT_SECONDS - elapsedSeconds),
      timedOut: false,
    };
  } catch {
    return { user: null, sessionId: null, idleRemainingSeconds: 0, timedOut: false };
  }
}

export async function getSessionUser(options?: {
  touchActivity?: boolean;
}): Promise<PortalUser | null> {
  const status = await getAdminSessionStatus(options);
  return status.user;
}

export async function revokeCurrentAdminSession(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return;
    }
    const decoded = decryptSessionPayload<SessionPayload>(token, getAuthSecret());
    if (decoded?.sessionId) {
      await dbQuery('UPDATE portal_admin_sessions SET revoked_at = NOW() WHERE session_id = $1', [
        decoded.sessionId,
      ]);
    }
  } catch {
    // Ignore revoke error cleanly
  }
}

export async function revokeAllAdminSessionsForUser(userId: number): Promise<void> {
  await dbQuery(
    'UPDATE portal_admin_sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
    [userId],
  );
}

export async function requirePortalRole(
  allowedRoles: PortalRole[] = ['admin', 'editor'],
  options?: { touchActivity?: boolean },
): Promise<PortalUser | null> {
  const user = await getSessionUser(options);
  if (!user || !allowedRoles.includes(user.role)) {
    return null;
  }
  return user;
}

export function createCustomerSessionToken(customer: {
  id: number;
  firebaseUid: string;
  email: string;
}): string {
  const payload: CustomerSessionPayload = {
    customerId: customer.id,
    firebaseUid: customer.firebaseUid,
    email: customer.email,
    exp: Math.floor(Date.now() / 1000) + CUSTOMER_SESSION_TTL_SECONDS,
  };
  return encryptSessionPayload(payload, getAuthSecret());
}

export function setCustomerSessionCookie(
  response: NextResponse,
  customer: { id: number; firebaseUid: string; email: string },
  secure = process.env.NODE_ENV === 'production',
): void {
  const token = createCustomerSessionToken(customer);
  response.cookies.set(CUSTOMER_SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: CUSTOMER_SESSION_TTL_SECONDS,
  });
}

export function clearCustomerSessionCookie(
  response: NextResponse,
  secure = process.env.NODE_ENV === 'production',
): void {
  response.cookies.set(CUSTOMER_SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 0,
  });
}

export async function getCustomerSession(): Promise<PortalCustomer | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CUSTOMER_SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return null;
    }

    const decoded = decryptSessionPayload<CustomerSessionPayload>(token, getAuthSecret());
    if (!decoded || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    const res = await dbQuery<{
      id: number;
      firebase_uid: string;
      name: string;
      email: string;
      phone: string;
      phone_digits: string;
      auth_provider: string;
      whatsapp_opt_in: boolean;
      photo_url: string;
      default_address_line: string;
      default_city: string;
      default_state: string;
      default_pincode: string;
      default_address_meta_json: CustomerAddressMeta;
    }>(
      `SELECT id, firebase_uid, name, email, phone, phone_digits, auth_provider,
              whatsapp_opt_in, photo_url, default_address_line, default_city,
              default_state, default_pincode, default_address_meta_json
       FROM portal_customers
       WHERE id = $1
       LIMIT 1`,
      [decoded.customerId],
    );

    const row = res.rows[0];
    if (!row || row.firebase_uid !== decoded.firebaseUid) {
      return null;
    }

    return {
      id: row.id,
      firebaseUid: row.firebase_uid,
      name: row.name,
      email: row.email,
      phone: row.phone,
      phoneDigits: row.phone_digits,
      authProvider: row.auth_provider,
      whatsappOptIn: Boolean(row.whatsapp_opt_in),
      photoUrl: row.photo_url,
      defaultAddressLine: row.default_address_line,
      defaultCity: row.default_city,
      defaultState: row.default_state,
      defaultPincode: row.default_pincode,
      defaultAddressMeta: row.default_address_meta_json ?? {},
    };
  } catch {
    return null;
  }
}
