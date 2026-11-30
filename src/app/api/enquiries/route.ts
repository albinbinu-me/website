import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { z } from 'zod';
import { content } from '@/content/site';
import { sha256Hex } from '@/lib/crypto';
import { dbQuery } from '@/lib/db';
import {
  blockIpForMinutes,
  getClientIp,
  getRequestHost,
  getRequestLocation,
  getSecuritySnapshot,
  recordVisitorEvent,
} from '@/lib/security';

const enquirySchema = z.object({
  name: z.string().trim().min(2),
  phone: z
    .string()
    .trim()
    .refine((val) => val.replace(/\D/g, '').length >= 10, {
      message: content.contactPage.form.validationErrors.phoneInvalid,
    }),
  productName: z.string().trim().max(150).optional().default(''),
  message: z.string().trim().min(5).max(2000),
  website: z.string().optional().default(''),
});

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ipHash: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ipHash);
  if (!entry || entry.resetAt < now) {
    rateLimitMap.set(ipHash, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 5;
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const host = getRequestHost(request.headers);
  const userAgent = request.headers.get('user-agent') ?? '';
  const location = getRequestLocation(request.headers);

  try {
    const ipHash = sha256Hex(ip || 'local');
    if (checkRateLimit(ipHash)) {
      const snapshot = await getSecuritySnapshot();
      if (ip !== '127.0.0.1' && !snapshot.allowedAdminIps.has(ip)) {
        await blockIpForMinutes(
          ip,
          20,
          'Automatic 20-min block: contact form rate limit exceeded',
          'auto-guard',
        );
      }
      await recordVisitorEvent({
        ip,
        host,
        method: 'POST',
        path: '/api/enquiries',
        eventType: 'enquiry_request',
        statusCode: 429,
        userAgent,
        location,
      });
      return NextResponse.json(
        { error: content.contactPage.form.validationErrors.rateLimited },
        { status: 429 },
      );
    }

    const body: unknown = await request.json();
    const parsed = enquirySchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const field = firstIssue?.path[0];
      const msg =
        field === 'name'
          ? content.contactPage.form.validationErrors.nameRequired
          : field === 'phone'
            ? content.contactPage.form.validationErrors.phoneInvalid
            : content.contactPage.form.validationErrors.messageRequired;
      await recordVisitorEvent({
        ip,
        host,
        method: 'POST',
        path: '/api/enquiries',
        eventType: 'enquiry_request',
        statusCode: 400,
        userAgent,
        location,
      });
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    // Honeypot triggered: pretend success silently so bots don't retry
    if (parsed.data.website.trim().length > 0) {
      await recordVisitorEvent({
        ip,
        host,
        method: 'POST',
        path: '/api/enquiries',
        eventType: 'enquiry_request',
        statusCode: 200,
        userAgent,
        location,
      });
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    const { name, phone, productName, message } = parsed.data;

    await dbQuery(
      'INSERT INTO portal_enquiries (name, phone, message, product_name, status) VALUES ($1, $2, $3, $4, $5)',
      [name, phone, message, productName, 'new'],
    );

    await recordVisitorEvent({
      ip,
      host,
      method: 'POST',
      path: `/api/enquiries (${name})`,
      eventType: 'enquiry_request',
      statusCode: 201,
      userAgent,
      location,
    });

    const apiKey = process.env.RESEND_API_KEY;
    const toEmail = process.env.ENQUIRY_TO_EMAIL || content.contact.email;
    const fromEmail = process.env.ENQUIRY_FROM_EMAIL || 'Mall of Decor <onboarding@resend.dev>';

    if (apiKey && !apiKey.includes('placeholder')) {
      const resend = new Resend(apiKey);
      await resend.emails.send({
        from: fromEmail,
        to: [toEmail],
        subject: `New Showroom Enquiry from ${name}${productName ? ` — ${productName}` : ''}`,
        text: [
          `Name: ${name}`,
          `Phone / WhatsApp: ${phone}`,
          productName ? `Product: ${productName}` : '',
          '',
          'Message:',
          message,
        ]
          .filter(Boolean)
          .join('\n'),
      });
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error('Enquiry submission failed:', error);
    return NextResponse.json(
      { error: content.contactPage.form.validationErrors.genericError },
      { status: 500 },
    );
  }
}
