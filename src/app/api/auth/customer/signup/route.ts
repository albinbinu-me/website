import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isSecureRequest, setCustomerSessionCookie, type PortalCustomer } from '@/lib/auth';
import { hashPassword, sha256Hex } from '@/lib/crypto';
import {
  formatIndianE164,
  normalizeIndianPhoneDigits,
  recordCustomerActivity,
} from '@/lib/customer-activity';
import { dbQuery } from '@/lib/db';

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name (at least 2 characters).').max(80),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  phone: z.string().trim().min(7, 'Please enter a valid phone number.').max(20),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  whatsappOptIn: z.boolean().optional(),
});

const signupAttempts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ipHash: string): boolean {
  const now = Date.now();
  const entry = signupAttempts.get(ipHash);
  if (!entry || entry.resetAt < now) {
    signupAttempts.set(ipHash, { count: 1, resetAt: now + 60_000 });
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
        { error: 'Too many signup attempts. Please wait a minute and try again.' },
        { status: 429 },
      );
    }

    const body: unknown = await request.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue =
        parsed.error.issues[0]?.message || 'Please check your registration details.';
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const phoneDigits = normalizeIndianPhoneDigits(parsed.data.phone);
    if (phoneDigits.length !== 10) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit Indian phone number.' },
        { status: 400 },
      );
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    const formattedPhone = formatIndianE164(phoneDigits) || parsed.data.phone;
    const existingRes = await dbQuery<{ id: number; auth_provider: string; email: string }>(
      `SELECT id, auth_provider, email
       FROM portal_customers
       WHERE LOWER(email) = $1 OR phone_digits = $2
       LIMIT 1`,
      [normalizedEmail, phoneDigits],
    );

    if (existingRes.rows[0]) {
      const providerNote =
        existingRes.rows[0].auth_provider === 'google'
          ? 'An account already exists with this email via Google Sign-In. Please continue with Google.'
          : 'An account already exists with this email or mobile number. Please sign in instead.';
      return NextResponse.json({ error: providerNote }, { status: 409 });
    }

    const localUid = `local_${crypto.randomUUID()}`;
    const passwordHash = hashPassword(parsed.data.password);

    const insertedRes = await dbQuery<{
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
    }>(
      `INSERT INTO portal_customers (
         firebase_uid, name, email, phone, phone_digits,
         password_hash, auth_provider, whatsapp_opt_in
       ) VALUES ($1, $2, $3, $4, $5, $6, 'password', $7)
       RETURNING id, firebase_uid, name, email, phone, phone_digits, auth_provider,
                 whatsapp_opt_in, photo_url, default_address_line, default_city,
                 default_state, default_pincode`,
      [
        localUid,
        parsed.data.name,
        normalizedEmail,
        formattedPhone,
        phoneDigits,
        passwordHash,
        parsed.data.whatsappOptIn ?? true,
      ],
    );

    const row = insertedRes.rows[0]!;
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
      defaultAddressMeta: {},
    };

    await recordCustomerActivity({
      customerId: customer.id,
      eventType: 'signup',
      meta: { provider: 'password' },
      request,
    });

    const response = NextResponse.json({ customer }, { status: 201 });
    setCustomerSessionCookie(
      response,
      { id: customer.id, firebaseUid: customer.firebaseUid, email: customer.email },
      isSecureRequest(request),
    );
    return response;
  } catch {
    return NextResponse.json(
      { error: 'Unable to create your account right now. Please try again.' },
      { status: 500 },
    );
  }
}
