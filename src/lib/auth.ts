import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { decryptSessionPayload, encryptSessionPayload } from '@/lib/crypto';
import { dbQuery } from '@/lib/db';

export type PortalRole = 'admin' | 'editor';

export interface PortalUser {
  id: number;
  name: string;
  email: string;
  role: PortalRole;
}

export interface PortalCustomer {
  id: number;
  firebaseUid: string;
  name: string;
  email: string;
  phone: string;
  photoUrl: string;
  defaultAddressLine: string;
  defaultCity: string;
  defaultState: string;
  defaultPincode: string;
}

interface SessionPayload {
  userId: number;
  email: string;
  role: PortalRole;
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
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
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

export function createSessionToken(user: PortalUser): string {
  const payload: SessionPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  return encryptSessionPayload(payload, getAuthSecret());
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
  secure = process.env.NODE_ENV === 'production',
): void {
  const token = createSessionToken(user);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(
  response: NextResponse,
  secure = process.env.NODE_ENV === 'production',
): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<PortalUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return null;
    }

    const decoded = decryptSessionPayload<SessionPayload>(token, getAuthSecret());
    if (!decoded || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    const res = await dbQuery<{
      id: number;
      name: string;
      email: string;
      role: PortalRole;
    }>('SELECT id, name, email, role FROM portal_users WHERE id = $1 LIMIT 1', [decoded.userId]);

    return res.rows[0] ?? null;
  } catch {
    return null;
  }
}

export async function requirePortalRole(
  allowedRoles: PortalRole[] = ['admin', 'editor'],
): Promise<PortalUser | null> {
  const user = await getSessionUser();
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
      photo_url: string;
      default_address_line: string;
      default_city: string;
      default_state: string;
      default_pincode: string;
    }>(
      `SELECT id, firebase_uid, name, email, phone, photo_url,
              default_address_line, default_city, default_state, default_pincode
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
      photoUrl: row.photo_url,
      defaultAddressLine: row.default_address_line,
      defaultCity: row.default_city,
      defaultState: row.default_state,
      defaultPincode: row.default_pincode,
    };
  } catch {
    return null;
  }
}
