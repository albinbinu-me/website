import { NextResponse } from 'next/server';
import { dbTransaction } from '@/lib/db';
import { verifyRazorpayWebhookSignature } from '@/lib/orders';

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

  const rawBody = await request.text();
  const signature = request.headers.get('x-razorpay-signature') ?? '';
  if (!verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 });
  }

  try {
    const body = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const event = body.event ?? '';
    const rzpOrderId = body.payload?.payment?.entity?.order_id ?? '';
    const rzpPaymentId = body.payload?.payment?.entity?.id ?? '';

    if (!rzpOrderId) {
      return NextResponse.json({ received: true });
    }

    if (event === 'payment.captured') {
      await dbTransaction(async (client) => {
        await client.query(
          `UPDATE portal_orders
           SET payment_status = 'paid',
               order_status = CASE WHEN order_status = 'pending' THEN 'confirmed' ELSE order_status END,
               razorpay_payment_id = CASE WHEN razorpay_payment_id = '' THEN $1 ELSE razorpay_payment_id END,
               updated_at = NOW()
           WHERE razorpay_order_id = $2`,
          [rzpPaymentId, rzpOrderId],
        );
      });
    } else if (event === 'payment.failed') {
      await dbTransaction(async (client) => {
        const orderRes = await client.query<{ id: number; payment_status: string }>(
          'SELECT id, payment_status FROM portal_orders WHERE razorpay_order_id = $1 FOR UPDATE',
          [rzpOrderId],
        );
        const order = orderRes.rows[0];
        if (!order || order.payment_status !== 'pending') {
          return;
        }

        const itemsRes = await client.query<{ product_id: number | null; quantity: number }>(
          'SELECT product_id, quantity FROM portal_order_items WHERE order_id = $1',
          [order.id],
        );
        for (const item of itemsRes.rows) {
          if (item.product_id) {
            await client.query(
              `UPDATE portal_products
               SET stock_qty = stock_qty + $1,
                   status = 'available',
                   updated_at = NOW()
               WHERE id = $2`,
              [item.quantity, item.product_id],
            );
          }
        }

        await client.query(
          `UPDATE portal_orders
           SET payment_status = 'failed',
               order_status = 'cancelled',
               updated_at = NOW()
           WHERE id = $1`,
          [order.id],
        );
      });
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
