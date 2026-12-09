import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isSecureRequest, setCustomerSessionCookie, type PortalCustomer } from '@/lib/auth';
import { hashPassword, sha256Hex } from '@/lib/crypto';
import { dbTransaction } from '@/lib/db';

const resetSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code sent to your email.'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid reset details.' },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const expectedHash = sha256Hex(`${email}:${parsed.data.code}`);

    const outcome = await dbTransaction(async (client) => {
      const resetRes = await client.query<{
        id: number;
        code_hash: string;
        attempts: number;
        expires_at: string;
        used_at: string | null;
      }>(
        `SELECT id, code_hash, attempts, expires_at::text, used_at::text
         FROM portal_customer_resets
         WHERE LOWER(email) = $1
         ORDER BY created_at DESC
         LIMIT 1
         FOR UPDATE`,
        [email],
      );

      const row = resetRes.rows[0];
      if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
        return {
          ok: false as const,
          error: 'Reset code expired or not found. Request a new code.',
        };
      }

      if (row.attempts >= 5) {
        return {
          ok: false as const,
          error: 'Too many invalid attempts. Request a new reset code.',
        };
      }

      if (row.code_hash !== expectedHash) {
        await client.query(
          'UPDATE portal_customer_resets SET attempts = attempts + 1 WHERE id = $1',
          [row.id],
        );
        return { ok: false as const, error: 'Incorrect 6-digit reset code.' };
      }

      await client.query('UPDATE portal_customer_resets SET used_at = NOW() WHERE id = $1', [
        row.id,
      ]);

      const nextHash = hashPassword(parsed.data.newPassword);
      const custRes = await client.query<{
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
        `UPDATE portal_customers
         SET password_hash = $1,
             auth_provider = 'password',
             last_login_at = NOW(),
             updated_at = NOW()
         WHERE LOWER(email) = $2
         RETURNING id, firebase_uid, name, email, phone, photo_url,
                   default_address_line, default_city, default_state, default_pincode`,
        [nextHash, email],
      );

      const custRow = custRes.rows[0];
      if (!custRow) {
        return { ok: false as const, error: 'Customer account not found.' };
      }

      return { ok: true as const, row: custRow };
    });

    if (!outcome.ok) {
      return NextResponse.json({ error: outcome.error }, { status: 400 });
    }

    const r = outcome.row;
    const customer: PortalCustomer = {
      id: r.id,
      firebaseUid: r.firebase_uid,
      name: r.name,
      email: r.email,
      phone: r.phone,
      photoUrl: r.photo_url,
      defaultAddressLine: r.default_address_line,
      defaultCity: r.default_city,
      defaultState: r.default_state,
      defaultPincode: r.default_pincode,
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
      { error: 'Unable to update password right now. Please try again.' },
      { status: 500 },
    );
  }
}
