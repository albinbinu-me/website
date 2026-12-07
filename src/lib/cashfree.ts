import crypto from 'node:crypto';
import { timingSafeEqualHex } from '@/lib/orders';

export type CashfreeMode = 'sandbox' | 'production';

export class CashfreeApiError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

export interface CashfreeConfig {
  enabled: boolean;
  mode: CashfreeMode;
  appId: string;
  secretKey: string;
  apiBase: string;
}

const CASHFREE_API_VERSION = '2023-08-01';

export function getCashfreeConfig(): CashfreeConfig {
  const appId = (process.env.CASHFREE_APP_ID ?? '').trim();
  const secretKey = (process.env.CASHFREE_SECRET_KEY ?? '').trim();
  const mode: CashfreeMode =
    process.env.CASHFREE_ENV?.trim().toLowerCase() === 'production' ? 'production' : 'sandbox';
  const apiBase =
    mode === 'production' ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';

  return {
    enabled: Boolean(appId && secretKey),
    mode,
    appId,
    secretKey,
    apiBase,
  };
}

export async function createCashfreeOrder(params: {
  orderId: string;
  orderAmountInr: number;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  returnUrl: string;
}): Promise<{ paymentSessionId: string; cfOrderId: string }> {
  const cfg = getCashfreeConfig();
  if (!cfg.enabled) {
    throw new CashfreeApiError('Cashfree credentials are not configured on the server.', 401);
  }
  if (!Number.isFinite(params.orderAmountInr) || params.orderAmountInr < 1) {
    throw new CashfreeApiError('Minimum Cashfree order amount is ₹1.', 400);
  }

  const sanitizedPhone = params.customerPhone.replace(/\D/g, '').slice(-10) || '9999999999';
  const res = await fetch(`${cfg.apiBase}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-version': CASHFREE_API_VERSION,
      'x-client-id': cfg.appId,
      'x-client-secret': cfg.secretKey,
    },
    body: JSON.stringify({
      order_id: params.orderId,
      order_amount: Number(params.orderAmountInr.toFixed(2)),
      order_currency: 'INR',
      customer_details: {
        customer_id: params.customerId,
        customer_name: params.customerName,
        customer_phone: sanitizedPhone,
        customer_email:
          params.customerEmail && params.customerEmail.includes('@')
            ? params.customerEmail
            : 'orders@mallofdecor.in',
      },
      order_meta: {
        return_url: params.returnUrl,
      },
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    payment_session_id?: string;
    cf_order_id?: string | number;
    message?: string;
  };

  if (res.status === 401 || res.status === 403) {
    throw new CashfreeApiError(
      payload.message ||
        'Cashfree authentication failed. Check CASHFREE_APP_ID & CASHFREE_SECRET_KEY.',
      401,
    );
  }
  if (!res.ok || !payload.payment_session_id) {
    throw new CashfreeApiError(
      payload.message || 'Unable to initialize Cashfree payment session right now.',
      500,
    );
  }

  return {
    paymentSessionId: payload.payment_session_id,
    cfOrderId: payload.cf_order_id ? String(payload.cf_order_id) : '',
  };
}

export async function fetchCashfreeOrderStatus(orderId: string): Promise<{
  orderStatus: string;
  cfOrderId: string;
}> {
  const cfg = getCashfreeConfig();
  if (!cfg.enabled) {
    throw new CashfreeApiError('Cashfree credentials are not configured.', 500);
  }

  const res = await fetch(`${cfg.apiBase}/orders/${encodeURIComponent(orderId)}`, {
    method: 'GET',
    headers: {
      'x-api-version': CASHFREE_API_VERSION,
      'x-client-id': cfg.appId,
      'x-client-secret': cfg.secretKey,
    },
    cache: 'no-store',
  });

  const payload = (await res.json().catch(() => ({}))) as {
    order_status?: string;
    cf_order_id?: string | number;
    message?: string;
  };

  if (!res.ok) {
    throw new CashfreeApiError(payload.message || 'Unable to verify Cashfree order.', 500);
  }

  return {
    orderStatus: (payload.order_status ?? '').toUpperCase(),
    cfOrderId: payload.cf_order_id ? String(payload.cf_order_id) : '',
  };
}

export function verifyCashfreeWebhookSignature(
  timestamp: string,
  rawBody: string,
  receivedSignature: string,
  secretKey: string,
): boolean {
  if (!timestamp || !rawBody || !receivedSignature || !secretKey) {
    return false;
  }
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) {
    return false;
  }
  // Reject stale webhook timestamps (> 5 minutes skew)
  const tsMs = tsNum < 10_000_000_000 ? tsNum * 1000 : tsNum;
  if (Math.abs(Date.now() - tsMs) > 5 * 60 * 1000) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secretKey)
    .update(`${timestamp}${rawBody}`)
    .digest('base64');

  return timingSafeEqualHex(expected, receivedSignature);
}
