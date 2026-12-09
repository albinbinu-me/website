import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCustomerSession } from '@/lib/auth';
import { dbQuery } from '@/lib/db';
import { resendOrderReceiptEmail, timingSafeEqualHex } from '@/lib/orders';

const resendSchema = z.object({
  token: z.string().trim().optional().default(''),
  email: z.string().trim().email('Please enter a valid email address.').max(160).optional(),
});

const orderResendCooldown = new Map<string, number>();

export async function POST(
  request: Request,
  context: { params: Promise<{ orderNumber: string }> },
) {
  const { orderNumber } = await context.params;
  if (!orderNumber) {
    return NextResponse.json({ error: 'Order number is required.' }, { status: 400 });
  }

  try {
    const body: unknown = await request.json().catch(() => ({}));
    const parsed = resendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid resend payload.' },
        { status: 400 },
      );
    }

    const [customer, orderRes] = await Promise.all([
      getCustomerSession(),
      dbQuery<{ order_token: string; customer_id: number | null; customer_email: string }>(
        'SELECT order_token, customer_id, customer_email FROM portal_orders WHERE order_number = $1 LIMIT 1',
        [orderNumber],
      ),
    ]);

    const orderRow = orderRes.rows[0];
    if (!orderRow) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const tokenAuthorized =
      Boolean(parsed.data.token) && timingSafeEqualHex(orderRow.order_token, parsed.data.token);
    const sessionAuthorized =
      Boolean(customer) && orderRow.customer_id !== null && orderRow.customer_id === customer?.id;

    if (!tokenAuthorized && !sessionAuthorized) {
      return NextResponse.json({ error: 'Unauthorized receipt access.' }, { status: 403 });
    }

    const effectiveTarget = parsed.data.email || orderRow.customer_email.trim();
    if (!effectiveTarget || !effectiveTarget.includes('@')) {
      return NextResponse.json(
        { error: 'Please enter a valid email address to receive your receipt.' },
        { status: 400 },
      );
    }

    const now = Date.now();
    const cooldownUntil = orderResendCooldown.get(orderNumber) ?? 0;
    if (cooldownUntil > now) {
      const waitSec = Math.ceil((cooldownUntil - now) / 1000);
      return NextResponse.json(
        { error: `Please wait ${waitSec} seconds before resending again.` },
        { status: 429 },
      );
    }

    const result = await resendOrderReceiptEmail({
      orderNumber,
      overrideEmail: parsed.data.email,
    });

    if (!result.customerSent) {
      const detail =
        result.customerError === 'sandbox_domain'
          ? 'Resend is still using onboarding@resend.dev (test mode), which blocks emails to external customer addresses until a custom domain is verified.'
          : 'Could not deliver the receipt email right now. Please check server email settings or print the receipt.';
      return NextResponse.json(
        {
          ok: false,
          emailSent: false,
          emailError: result.customerError ?? 'send_failed',
          error: detail,
        },
        { status: 502 },
      );
    }

    orderResendCooldown.set(orderNumber, now + 45_000);
    return NextResponse.json({
      ok: true,
      emailSent: true,
      recipientEmail: result.recipientEmail,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to resend receipt email.' }, { status: 500 });
  }
}
