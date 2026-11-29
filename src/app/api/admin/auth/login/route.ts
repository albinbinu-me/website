import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isSecureRequest, setSessionCookie } from '@/lib/auth';
import { sha256Hex, verifyPassword } from '@/lib/crypto';
import { dbQuery } from '@/lib/db';

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ipHash: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ipHash);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(ipHash, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 10;
}

export async function POST(request: Request) {
  try {
    const forwarded = request.headers.get('x-forwarded-for') ?? 'local';
    const ipHash = sha256Hex(forwarded.split(',')[0]?.trim() || 'local');
    if (isRateLimited(ipHash)) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please wait a minute.' },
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
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const portalUser = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      role: userRow.role,
    };

    const response = NextResponse.json({ user: portalUser }, { status: 200 });
    setSessionCookie(response, portalUser, isSecureRequest(request));
    return response;
  } catch (error) {
    console.error('Admin login error:', error);
    return NextResponse.json({ error: 'Unable to process login right now.' }, { status: 500 });
  }
}
