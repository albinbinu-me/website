import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminSessionRecord, isSecureRequest, setSessionCookie } from '@/lib/auth';
import { sha256Hex, verifyPassword } from '@/lib/crypto';
import { dbQuery } from '@/lib/db';
import { getClientIp, getRequestHost, getRequestLocation, logSecurityEvent } from '@/lib/security';

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const loginAttempts = new Map<string, { count: number; lockedUntil: number; resetAt: number }>();

function checkAndTrackRateLimit(key: string): { limited: boolean; waitSeconds: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (entry && entry.lockedUntil > now) {
    return {
      limited: true,
      waitSeconds: Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000)),
    };
  }
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(key, { count: 1, lockedUntil: 0, resetAt: now + 5 * 60_000 });
    return { limited: false, waitSeconds: 0 };
  }
  entry.count += 1;
  if (entry.count > 5) {
    entry.lockedUntil = now + 5 * 60_000;
    return { limited: true, waitSeconds: 300 };
  }
  return { limited: false, waitSeconds: 0 };
}

function resetRateLimit(key: string) {
  loginAttempts.delete(key);
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const ipHash = sha256Hex(ip);
  const host = getRequestHost(request.headers);
  const userAgent = request.headers.get('user-agent') ?? '';
  const location = getRequestLocation(request.headers);

  try {
    const rate = checkAndTrackRateLimit(ipHash);
    if (rate.limited) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Locked for ${Math.ceil(rate.waitSeconds / 60)} minute(s).`,
        },
        { status: 429 },
      );
    }

    const body: unknown = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Valid email and password are required.' },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const res = await dbQuery<{
      id: number;
      name: string;
      email: string;
      password_hash: string;
      role: 'admin' | 'editor';
    }>(
      'SELECT id, name, email, password_hash, role FROM portal_users WHERE LOWER(email) = $1 LIMIT 1',
      [email],
    );

    const userRow = res.rows[0];
    if (!userRow || !verifyPassword(parsed.data.password, userRow.password_hash)) {
      void logSecurityEvent({
        ip,
        host,
        method: 'POST',
        path: '/api/admin/auth/login',
        eventType: 'admin_access',
        statusCode: 401,
        userAgent,
        location,
      });
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    resetRateLimit(ipHash);

    const portalUser = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      role: userRow.role,
    };

    const sessionId = await createAdminSessionRecord(portalUser, ip, userAgent);

    void logSecurityEvent({
      ip,
      host,
      method: 'POST',
      path: '/api/admin/auth/login',
      eventType: 'admin_access',
      statusCode: 200,
      userAgent,
      location,
    });

    const response = NextResponse.json(
      { user: portalUser, idleTimeoutSeconds: 600 },
      {
        status: 200,
        headers: {
          'Cache-Control': 'private, no-store',
        },
      },
    );
    setSessionCookie(response, portalUser, sessionId, isSecureRequest(request));
    return response;
  } catch (error) {
    console.error('Admin login error:', error);
    return NextResponse.json({ error: 'Unable to process login right now.' }, { status: 500 });
  }
}
