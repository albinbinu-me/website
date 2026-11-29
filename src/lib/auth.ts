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

interface SessionPayload {
  userId: number;
  email: string;
  role: PortalRole;
  exp: number;
}

export const SESSION_COOKIE_NAME = 'mod_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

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
