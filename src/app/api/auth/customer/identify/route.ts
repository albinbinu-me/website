import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sha256Hex } from '@/lib/crypto';
import { normalizeIndianPhoneDigits } from '@/lib/customer-activity';
import { dbQuery } from '@/lib/db';

const identifySchema = z.object({
  identifier: z.string().trim().min(3).max(160).optional(),
  email: z.string().trim().min(3).max(160).optional(),
});

const identifyAttempts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ipHash: string): boolean {
  const now = Date.now();
  const entry = identifyAttempts.get(ipHash);
  if (!entry || entry.resetAt < now) {
    identifyAttempts.set(ipHash, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 25;
}

export async function POST(request: Request) {
  try {
    const forwarded = request.headers.get('x-forwarded-for') ?? 'local';
    const ipHash = sha256Hex(forwarded.split(',')[0]?.trim() || 'local');
    if (isRateLimited(ipHash)) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a moment and try again.' },
        { status: 429 },
      );
    }

    const body: unknown = await request.json();
    const parsed = identifySchema.safeParse(body);
    const raw = (parsed.data?.identifier || parsed.data?.email || '').trim();
    if (!parsed.success || !raw) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit mobile number or email address.' },
        { status: 400 },
      );
    }

    const looksLikeEmail = raw.includes('@');
    if (looksLikeEmail) {
      const emailCheck = z.string().email().safeParse(raw);
      if (!emailCheck.success) {
        return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
      }
      const normalizedEmail = raw.toLowerCase();
      const res = await dbQuery<{
        name: string;
        auth_provider: string;
        password_hash: string;
        phone_digits: string;
      }>(
        `SELECT name, auth_provider, password_hash, phone_digits
         FROM portal_customers
         WHERE LOWER(email) = $1
         LIMIT 1`,
        [normalizedEmail],
      );

      const row = res.rows[0];
      if (!row) {
        return NextResponse.json({
          exists: false,
          mode: 'email',
          provider: null,
          firstName: null,
          email: normalizedEmail,
          phoneDigits: null,
        });
      }

      const provider = row.password_hash
        ? 'password'
        : row.auth_provider === 'phone'
          ? 'phone'
          : 'google';

      return NextResponse.json({
        exists: true,
        mode: 'email',
        provider,
        firstName: row.name.trim().split(/\s+/)[0] || null,
        email: normalizedEmail,
        phoneDigits: row.phone_digits || null,
      });
    }

    const tenDigits = normalizeIndianPhoneDigits(raw);
    if (tenDigits.length !== 10) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit Indian mobile number or email address.' },
        { status: 400 },
      );
    }

    const phoneRes = await dbQuery<{
      name: string;
      email: string;
      auth_provider: string;
      password_hash: string;
    }>(
      `SELECT name, email, auth_provider, password_hash
       FROM portal_customers
       WHERE phone_digits = $1
       LIMIT 1`,
      [tenDigits],
    );

    const phoneRow = phoneRes.rows[0];
    return NextResponse.json({
      exists: Boolean(phoneRow),
      mode: 'phone',
      provider: phoneRow ? (phoneRow.password_hash ? 'password' : 'phone') : 'phone',
      firstName: phoneRow ? phoneRow.name.trim().split(/\s+/)[0] || null : null,
      email: phoneRow?.email || null,
      phoneDigits: tenDigits,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to check account right now. Please try again.' },
      { status: 500 },
    );
  }
}
