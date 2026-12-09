import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  isSecureRequest,
  setCustomerSessionCookie,
  type CustomerAddressMeta,
  type PortalCustomer,
} from '@/lib/auth';
import { sha256Hex, verifyPassword } from '@/lib/crypto';
import { normalizeIndianPhoneDigits, recordCustomerActivity } from '@/lib/customer-activity';
import { dbQuery } from '@/lib/db';

const loginSchema = z.object({
  email: z.string().trim().min(3).max(160).optional(),
  identifier: z.string().trim().min(3).max(160).optional(),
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
    const identifier = (parsed.data?.identifier || parsed.data?.email || '').trim();
    if (!parsed.success || !identifier) {
      return NextResponse.json(
        { error: 'Valid email or mobile number and password are required.' },
        { status: 400 },
      );
    }

    const normalizedEmail = identifier.includes('@') ? identifier.toLowerCase() : '';
    const phoneDigits = identifier.includes('@') ? '' : normalizeIndianPhoneDigits(identifier);

    const res = await dbQuery<{
      id: number;
      firebase_uid: string;
      name: string;
      email: string;
      phone: string;
      phone_digits: string;
      whatsapp_opt_in: boolean;
      photo_url: string;
      password_hash: string;
      auth_provider: string;
      default_address_line: string;
      default_city: string;
      default_state: string;
      default_pincode: string;
      default_address_meta_json: CustomerAddressMeta;
    }>(
      `SELECT id, firebase_uid, name, email, phone, phone_digits, whatsapp_opt_in,
              photo_url, password_hash, auth_provider, default_address_line,
              default_city, default_state, default_pincode, default_address_meta_json
       FROM portal_customers
       WHERE ($1 <> '' AND LOWER(email) = $1) OR ($2 <> '' AND phone_digits = $2)
       LIMIT 1`,
      [normalizedEmail, phoneDigits],
    );

    const row = res.rows[0];
    if (!row) {
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }
    if (!row.password_hash) {
      return NextResponse.json(
        {
          error:
            row.auth_provider === 'phone'
              ? 'This account signs in via Mobile OTP. Click Send OTP instead.'
              : 'This account uses Google Sign-In. Please click Continue with Google.',
        },
        { status: 401 },
      );
    }
    if (!verifyPassword(parsed.data.password, row.password_hash)) {
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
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

    await recordCustomerActivity({
      customerId: customer.id,
      eventType: 'login',
      meta: { provider: 'password' },
      request,
    });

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
