import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sha256Hex } from '@/lib/crypto';
import { dbQuery } from '@/lib/db';

const identifySchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(160),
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
  return entry.count > 20;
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
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please enter a valid email address.' },
        { status: 400 },
      );
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    const res = await dbQuery<{ name: string; auth_provider: string; password_hash: string }>(
      `SELECT name, auth_provider, password_hash
       FROM portal_customers
       WHERE LOWER(email) = $1
       LIMIT 1`,
      [normalizedEmail],
    );

    const row = res.rows[0];
    if (!row) {
      return NextResponse.json({
        exists: false,
        provider: null,
        firstName: null,
      });
    }

    const firstName = row.name.trim().split(/\s+/)[0] || null;
    const provider = row.password_hash ? 'password' : 'google';

    return NextResponse.json({
      exists: true,
      provider,
      firstName,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to check account right now. Please try again.' },
      { status: 500 },
    );
  }
}
