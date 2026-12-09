import { NextResponse } from 'next/server';
import { z } from 'zod';
import { dbQuery } from '@/lib/db';
import {
  markOrderPaidByOrderNumber,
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
      order_token: string;
      razorpay_order_id: string;
    }>(
      `SELECT order_token, razorpay_order_id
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

    const paidResult = await markOrderPaidByOrderNumber(v.orderNumber, v.razorpayPaymentId);
    return NextResponse.json({
      ok: paidResult.paid,
      emailSent: paidResult.customerEmailSent,
      emailError: paidResult.customerEmailError ?? '',
    });
  } catch {
    return NextResponse.json({ error: 'Unable to verify payment.' }, { status: 500 });
  }
}
