import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  isSecureRequest,
  setCustomerSessionCookie,
  type CustomerAddressMeta,
  type PortalCustomer,
} from '@/lib/auth';
import { hashPassword } from '@/lib/crypto';
import { formatIndianE164, recordCustomerActivity } from '@/lib/customer-activity';
import { dbQuery } from '@/lib/db';
import { verifyFirebaseIdToken } from '@/lib/firebase-server';

const firebaseLoginSchema = z.object({
  idToken: z.string().trim().min(20),
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().max(160).optional().or(z.literal('')),
  password: z.string().min(8).max(128).optional().or(z.literal('')),
  whatsappOptIn: z.boolean().optional(),
});

interface CustomerDbRow {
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
  default_address_meta_json: CustomerAddressMeta;
}

function mapCustomerRow(row: CustomerDbRow): PortalCustomer {
  return {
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
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = firebaseLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid verification payload.' }, { status: 400 });
    }

    const verified = await verifyFirebaseIdToken(parsed.data.idToken);
    const optionalEmail = parsed.data.email ? parsed.data.email.trim().toLowerCase() : '';
    const resolvedEmail = verified.email || optionalEmail;
    const resolvedPhoneDigits = verified.phoneDigits;
    const resolvedPhoneDisplay =
      verified.phoneNumber || (resolvedPhoneDigits ? formatIndianE164(resolvedPhoneDigits) : '');
    const resolvedName = parsed.data.name?.trim() || verified.name;
    const nextPasswordHash = parsed.data.password ? hashPassword(parsed.data.password) : '';

    const existingRes = await dbQuery<CustomerDbRow>(
      `SELECT id, firebase_uid, name, email, phone, phone_digits, auth_provider,
              whatsapp_opt_in, photo_url, default_address_line, default_city,
              default_state, default_pincode, default_address_meta_json
       FROM portal_customers
       WHERE firebase_uid = $1
          OR ($2 <> '' AND phone_digits = $2)
          OR ($3 <> '' AND LOWER(email) = $3)
       LIMIT 1`,
      [verified.uid, resolvedPhoneDigits, resolvedEmail],
    );

    let saved: PortalCustomer;
    let isNewUser = false;
    const existing = existingRes.rows[0];

    if (existing) {
      const updatedRes = await dbQuery<CustomerDbRow>(
        `UPDATE portal_customers
         SET firebase_uid = $1,
             email = CASE WHEN $2 <> '' THEN $2 ELSE email END,
             phone = CASE WHEN $3 <> '' THEN $3 ELSE phone END,
             phone_digits = CASE WHEN $4 <> '' THEN $4 ELSE phone_digits END,
             auth_provider = $5,
             name = CASE WHEN $6 <> '' AND (name = '' OR name LIKE 'Customer %') THEN $6 ELSE name END,
             photo_url = CASE WHEN $7 <> '' THEN $7 ELSE photo_url END,
             password_hash = CASE WHEN $8 <> '' THEN $8 ELSE password_hash END,
             whatsapp_opt_in = COALESCE($9, whatsapp_opt_in),
             last_login_at = NOW(),
             updated_at = NOW()
         WHERE id = $10
         RETURNING id, firebase_uid, name, email, phone, phone_digits, auth_provider,
                   whatsapp_opt_in, photo_url, default_address_line, default_city,
                   default_state, default_pincode, default_address_meta_json`,
        [
          verified.uid,
          resolvedEmail,
          resolvedPhoneDisplay,
          resolvedPhoneDigits,
          verified.provider,
          resolvedName,
          verified.picture,
          nextPasswordHash,
          typeof parsed.data.whatsappOptIn === 'boolean' ? parsed.data.whatsappOptIn : null,
          existing.id,
        ],
      );
      saved = mapCustomerRow(updatedRes.rows[0]!);
    } else {
      isNewUser = true;
      const insertedRes = await dbQuery<CustomerDbRow>(
        `INSERT INTO portal_customers (
           firebase_uid, name, email, phone, phone_digits,
           photo_url, password_hash, auth_provider, whatsapp_opt_in
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, firebase_uid, name, email, phone, phone_digits, auth_provider,
                   whatsapp_opt_in, photo_url, default_address_line, default_city,
                   default_state, default_pincode, default_address_meta_json`,
        [
          verified.uid,
          resolvedName,
          resolvedEmail,
          resolvedPhoneDisplay,
          resolvedPhoneDigits,
          verified.picture,
          nextPasswordHash,
          verified.provider,
          parsed.data.whatsappOptIn ?? true,
        ],
      );
      saved = mapCustomerRow(insertedRes.rows[0]!);
    }

    await recordCustomerActivity({
      customerId: saved.id,
      eventType: isNewUser ? 'signup' : 'login',
      meta: { provider: verified.provider },
      request,
    });

    const response = NextResponse.json({ customer: saved, isNewUser });
    setCustomerSessionCookie(
      response,
      { id: saved.id, firebaseUid: saved.firebaseUid, email: saved.email },
      isSecureRequest(request),
    );
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to complete verification right now.';
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
