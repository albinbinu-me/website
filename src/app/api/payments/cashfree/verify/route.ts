import { NextResponse } from 'next/server';
import { z } from 'zod';
import { CashfreeApiError, fetchCashfreeOrderStatus } from '@/lib/cashfree';
import { dbQuery } from '@/lib/db';
import {
  markOrderFailedAndRestoreStock,
  markOrderPaidByOrderNumber,
  timingSafeEqualHex,
} from '@/lib/orders';

const verifySchema = z.object({
  orderNumber: z.string().trim().min(1),
  orderToken: z.string().trim().min(1),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid verification payload.' }, { status: 400 });
    }

    const { orderNumber, orderToken } = parsed.data;
    const orderRes = await dbQuery<{ order_token: string; payment_status: string }>(
      'SELECT order_token, payment_status FROM portal_orders WHERE order_number = $1 LIMIT 1',
      [orderNumber],
    );

    const found = orderRes.rows[0];
    if (!found || !timingSafeEqualHex(found.order_token, orderToken)) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    if (found.payment_status === 'paid') {
      return NextResponse.json({ paid: true, emailSent: false });
    }

    const statusRes = await fetchCashfreeOrderStatus(orderNumber);
    if (statusRes.orderStatus === 'PAID') {
      const result = await markOrderPaidByOrderNumber(orderNumber, statusRes.cfOrderId);
      return NextResponse.json({ paid: result.paid, emailSent: result.customerEmailSent });
    }

    if (
      statusRes.orderStatus === 'EXPIRED' ||
      statusRes.orderStatus === 'CANCELLED' ||
      statusRes.orderStatus === 'TERMINATED'
    ) {
      await markOrderFailedAndRestoreStock(orderNumber);
      return NextResponse.json(
        { error: 'Payment was cancelled or expired.', paid: false },
        { status: 400 },
      );
    }

    return NextResponse.json({ paid: false, status: statusRes.orderStatus });
  } catch (error) {
    const status = error instanceof CashfreeApiError ? error.statusCode : 500;
    const msg = error instanceof Error ? error.message : 'Unable to verify Cashfree payment.';
    return NextResponse.json({ error: msg }, { status });
  }
}
