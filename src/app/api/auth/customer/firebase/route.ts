import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isSecureRequest, setCustomerSessionCookie, type PortalCustomer } from '@/lib/auth';
import { dbQuery } from '@/lib/db';
import { verifyFirebaseIdToken } from '@/lib/firebase-server';

const firebaseLoginSchema = z.object({
  idToken: z.string().trim().min(20),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = firebaseLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid verification token.' }, { status: 400 });
    }

    const verified = await verifyFirebaseIdToken(parsed.data.idToken);

    const existingRes = await dbQuery<{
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
      `SELECT id, firebase_uid, name, email, phone, photo_url,
              default_address_line, default_city, default_state, default_pincode
       FROM portal_customers
       WHERE firebase_uid = $1 OR email = $2
       LIMIT 1`,
      [verified.uid, verified.email],
    );

    let saved: PortalCustomer;
    const existing = existingRes.rows[0];
    if (existing) {
      const updatedRes = await dbQuery<{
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
         SET firebase_uid = $1,
             email = $2,
             auth_provider = 'google',
             name = CASE WHEN name = '' THEN $3 ELSE name END,
             photo_url = CASE WHEN $4 <> '' THEN $4 ELSE photo_url END,
             last_login_at = NOW(),
             updated_at = NOW()
         WHERE id = $5
         RETURNING id, firebase_uid, name, email, phone, photo_url,
                   default_address_line, default_city, default_state, default_pincode`,
        [verified.uid, verified.email, verified.name, verified.picture, existing.id],
      );
      const row = updatedRes.rows[0]!;
      saved = {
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
    } else {
      const insertedRes = await dbQuery<{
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
        `INSERT INTO portal_customers (firebase_uid, name, email, photo_url)
         VALUES ($1, $2, $3, $4)
         RETURNING id, firebase_uid, name, email, phone, photo_url,
                   default_address_line, default_city, default_state, default_pincode`,
        [verified.uid, verified.name, verified.email, verified.picture],
      );
      const row = insertedRes.rows[0]!;
      saved = {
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
    }

    const response = NextResponse.json({ customer: saved });
    setCustomerSessionCookie(
      response,
      { id: saved.id, firebaseUid: saved.firebaseUid, email: saved.email },
      isSecureRequest(request),
    );
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to complete Google verification.';
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
