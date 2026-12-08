import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isSecureRequest, setCustomerSessionCookie, type PortalCustomer } from '@/lib/auth';
import { sha256Hex, verifyPassword } from '@/lib/crypto';
import { dbQuery } from '@/lib/db';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Please enter your password.'),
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
  return entry.count > 12;
}

export async function POST(request: Request) {
  try {
    const forwarded = request.headers.get('x-forwarded-for') ?? 'local';
    const ipHash = sha256Hex(forwarded.split(',')[0]?.trim() || 'local');
    if (isRateLimited(ipHash)) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please wait a minute and try again.' },
        { status: 429 },
      );
    }

    const body: unknown = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Valid email and password are required.' },
        { status: 400 },
      );
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    const res = await dbQuery<{
      id: number;
      firebase_uid: string;
      name: string;
      email: string;
      phone: string;
      photo_url: string;
      password_hash: string;
      auth_provider: string;
      default_address_line: string;
      default_city: string;
      default_state: string;
      default_pincode: string;
    }>(
      `SELECT id, firebase_uid, name, email, phone, photo_url, password_hash, auth_provider,
              default_address_line, default_city, default_state, default_pincode
       FROM portal_customers
       WHERE LOWER(email) = $1
       LIMIT 1`,
      [normalizedEmail],
    );

    const row = res.rows[0];
    if (!row) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }
    if (!row.password_hash) {
      return NextResponse.json(
        { error: 'This account uses Google Sign-In. Please click Continue with Google.' },
        { status: 401 },
      );
    }
    if (!verifyPassword(parsed.data.password, row.password_hash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    await dbQuery(
      'UPDATE portal_customers SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1',
      [row.id],
    );

    const customer: PortalCustomer = {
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

    const response = NextResponse.json({ customer });
    setCustomerSessionCookie(
      response,
      { id: customer.id, firebaseUid: customer.firebaseUid, email: customer.email },
      isSecureRequest(request),
    );
    return response;
  } catch {
    return NextResponse.json(
      { error: 'Unable to sign in right now. Please try again.' },
      { status: 500 },
    );
  }
}
