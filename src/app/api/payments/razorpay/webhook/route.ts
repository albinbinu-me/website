import { NextResponse } from 'next/server';
import { dbQuery } from '@/lib/db';
import {
  markOrderFailedAndRestoreStock,
  markOrderPaidByOrderNumber,
  verifyRazorpayWebhookSignature,
} from '@/lib/orders';

export const runtime = 'nodejs';

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
      };
    };
  };
}

export async function POST(request: Request) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET ?? '';
  if (!webhookSecret) {
    return NextResponse.json({ error: 'Webhook secret not configured.' }, { status: 500 });
  }

  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-razorpay-signature') ?? '';
    if (!verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret)) {
      return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
    }

    const body = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const paymentEntity = body.payload?.payment?.entity;
    const razorpayOrderId = paymentEntity?.order_id ?? '';
    const razorpayPaymentId = paymentEntity?.id ?? '';

    if (!razorpayOrderId) {
      return NextResponse.json({ ok: true });
    }

    const orderRes = await dbQuery<{ order_number: string }>(
      'SELECT order_number FROM portal_orders WHERE razorpay_order_id = $1 LIMIT 1',
      [razorpayOrderId],
    );
    const orderNumber = orderRes.rows[0]?.order_number;
    if (!orderNumber) {
      return NextResponse.json({ ok: true });
    }

    if (body.event === 'payment.captured') {
      await markOrderPaidByOrderNumber(orderNumber, razorpayPaymentId);
    } else if (body.event === 'payment.failed') {
      await markOrderFailedAndRestoreStock(orderNumber);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
