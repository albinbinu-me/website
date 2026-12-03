import { NextResponse } from 'next/server';
import { z } from 'zod';
import { dbQuery } from '@/lib/db';
import {
  sendOrderEmailNotification,
  timingSafeEqualHex,
  verifyRazorpayPaymentSignature,
} from '@/lib/orders';

const verifySchema = z.object({
  orderNumber: z.string().trim().min(1),
  orderToken: z.string().trim().min(1),
  razorpayOrderId: z.string().trim().min(1),
  razorpayPaymentId: z.string().trim().min(1),
  razorpaySignature: z.string().trim().min(1),
});

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_KEY_SECRET ?? '';
  if (!secret) {
    return NextResponse.json({ error: 'Razorpay key secret is not configured.' }, { status: 500 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid verification payload.' }, { status: 400 });
    }

    const v = parsed.data;
    const orderRes = await dbQuery<{
      id: number;
      order_token: string;
      razorpay_order_id: string;
      customer_name: string;
      customer_phone: string;
      customer_email: string;
      delivery_method: string;
      total_inr: number;
      payment_status: string;
    }>(
      `SELECT id, order_token, razorpay_order_id, customer_name, customer_phone, customer_email,
              delivery_method, total_inr, payment_status
       FROM portal_orders
       WHERE order_number = $1
       LIMIT 1`,
      [v.orderNumber],
    );

    const order = orderRes.rows[0];
    if (!order || !timingSafeEqualHex(order.order_token, v.orderToken)) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }
    if (order.razorpay_order_id !== v.razorpayOrderId) {
      return NextResponse.json({ error: 'Razorpay order mismatch.' }, { status: 400 });
    }

    const valid = verifyRazorpayPaymentSignature(
      v.razorpayOrderId,
      v.razorpayPaymentId,
      v.razorpaySignature,
      secret,
    );
    if (!valid) {
      return NextResponse.json(
        { error: 'Payment signature verification failed.' },
        { status: 400 },
      );
    }

    if (order.payment_status !== 'paid') {
      await dbQuery(
        `UPDATE portal_orders
         SET payment_status = 'paid',
             order_status = CASE WHEN order_status = 'pending' THEN 'confirmed' ELSE order_status END,
             razorpay_payment_id = $1,
             updated_at = NOW()
         WHERE id = $2`,
        [v.razorpayPaymentId, order.id],
      );

      const itemsRes = await dbQuery<{
        product_name: string;
        quantity: number;
        line_total_inr: number;
      }>(
        'SELECT product_name, quantity, line_total_inr FROM portal_order_items WHERE order_id = $1',
        [order.id],
      );

      void sendOrderEmailNotification({
        orderNumber: v.orderNumber,
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        customerEmail: order.customer_email,
        paymentMethod: 'Razorpay Online',
        paymentStatus: 'paid',
        deliveryMethod: order.delivery_method,
        totalInr: order.total_inr,
        itemsSummary: itemsRes.rows.map(
          (i) => `- ${i.product_name} × ${i.quantity} (₹${i.line_total_inr})`,
        ),
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to verify payment.' }, { status: 500 });
  }
}
