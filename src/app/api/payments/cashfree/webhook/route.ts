import { NextResponse } from 'next/server';
import { getCashfreeConfig, verifyCashfreeWebhookSignature } from '@/lib/cashfree';
import { markOrderFailedAndRestoreStock, markOrderPaidByOrderNumber } from '@/lib/orders';

export const runtime = 'nodejs';

interface CashfreeWebhookPayload {
  type?: string;
  data?: {
    order?: {
      order_id?: string;
    };
    payment?: {
      cf_payment_id?: string | number;
      payment_status?: string;
    };
  };
}

export async function POST(request: Request) {
  const cfg = getCashfreeConfig();
  if (!cfg.secretKey) {
    return NextResponse.json({ error: 'Cashfree webhook secret not configured.' }, { status: 500 });
  }

  try {
    const rawBody = await request.text();
    const timestamp = request.headers.get('x-webhook-timestamp') ?? '';
    const signature = request.headers.get('x-webhook-signature') ?? '';

    if (!verifyCashfreeWebhookSignature(timestamp, rawBody, signature, cfg.secretKey)) {
      return NextResponse.json({ error: 'Invalid Cashfree webhook signature.' }, { status: 401 });
    }

    const event = JSON.parse(rawBody) as CashfreeWebhookPayload;
    const orderNumber = event.data?.order?.order_id ?? '';
    const cfPaymentId = event.data?.payment?.cf_payment_id
      ? String(event.data.payment.cf_payment_id)
      : '';

    if (!orderNumber) {
      return NextResponse.json({ ok: true });
    }

    if (event.type === 'PAYMENT_SUCCESS_WEBHOOK') {
      await markOrderPaidByOrderNumber(orderNumber, cfPaymentId);
    } else if (
      event.type === 'PAYMENT_FAILED_WEBHOOK' ||
      event.type === 'PAYMENT_USER_DROPPED_WEBHOOK'
    ) {
      await markOrderFailedAndRestoreStock(orderNumber);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to process Cashfree webhook.' }, { status: 500 });
  }
}
