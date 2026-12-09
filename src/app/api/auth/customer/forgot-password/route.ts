import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { z } from 'zod';
import { content } from '@/content/site';
import { sha256Hex } from '@/lib/crypto';
import { dbQuery } from '@/lib/db';

const forgotSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(160),
});

const resetCooldownMap = new Map<string, number>();

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please enter a valid email address.' },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const now = Date.now();
    const nextAllowed = resetCooldownMap.get(email) ?? 0;
    if (nextAllowed > now) {
      return NextResponse.json(
        { error: 'Please wait 60 seconds before requesting another verification code.' },
        { status: 429 },
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || apiKey.includes('placeholder')) {
      return NextResponse.json(
        {
          error:
            'Password reset email is not configured yet. Please sign in with Google or message our showroom.',
        },
        { status: 503 },
      );
    }

    const customerRes = await dbQuery<{ id: number; name: string; password_hash: string }>(
      `SELECT id, name, password_hash
       FROM portal_customers
       WHERE LOWER(email) = $1
       LIMIT 1`,
      [email],
    );

    const customer = customerRes.rows[0];
    if (!customer) {
      return NextResponse.json(
        { error: 'No account found for that email address.' },
        { status: 404 },
      );
    }

    if (!customer.password_hash) {
      return NextResponse.json(
        { error: 'This account signs in via Google. Click Continue with Google instead.' },
        { status: 400 },
      );
    }

    const code = String(crypto.randomInt(100_000, 1_000_000));
    const codeHash = sha256Hex(`${email}:${code}`);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await dbQuery(
      `INSERT INTO portal_customer_resets (email, code_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [email, codeHash, expiresAt],
    );

    const resend = new Resend(apiKey);
    const from = process.env.ENQUIRY_FROM_EMAIL || 'Mall of Decor <onboarding@resend.dev>';
    const sendResult = await resend.emails.send({
      from,
      to: [email],
      subject: `Reset Code: ${code} | ${content.brand.name}`,
      text: `Hello ${customer.name},\n\nUse this 6-digit code to reset your ${content.brand.name} password: ${code}\n\nThis code expires in 15 minutes.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#fbfbfd;color:#1d1d1f;">
        <div style="background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;padding:24px;">
          <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#9a7b16;">${content.brand.name}</p>
          <h2 style="margin:10px 0 6px;font-size:20px;">Password Reset Code</h2>
          <p style="margin:0 0 18px;font-size:13px;color:#52525b;">Enter this 6-digit code in the website window to set a new password. It expires in 15 minutes.</p>
          <div style="background:#faf9f6;border:1px solid #e5e2dc;border-radius:12px;padding:14px;text-align:center;font-size:26px;font-weight:700;letter-spacing:6px;color:#1d1d1f;">
            ${code}
          </div>
        </div>
      </div>`,
    });

    if (sendResult.error) {
      return NextResponse.json(
        {
          error:
            'Could not dispatch email right now. Please try Continue with Google or contact showroom.',
        },
        { status: 502 },
      );
    }

    resetCooldownMap.set(email, now + 60_000);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to send recovery code right now.' }, { status: 500 });
  }
}
