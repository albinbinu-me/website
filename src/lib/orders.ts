import crypto from 'node:crypto';
import { Resend } from 'resend';
import { formatInrPrice } from '@/lib/whatsapp';

export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `MOD-${y}${m}${d}-${suffix}`;
}

export function generateOrderToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) {
    return false;
  }
  try {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) {
      return false;
    }
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export function verifyRazorpayPaymentSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string,
  secret: string,
): boolean {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
  return timingSafeEqualHex(expected, signature);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string,
  webhookSecret: string,
): boolean {
  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  return timingSafeEqualHex(expected, signature);
}

export async function sendOrderEmailNotification(params: {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  paymentMethod: string;
  paymentStatus: string;
  deliveryMethod: string;
  totalInr: number;
  itemsSummary: string[];
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return;
  }
  const from = process.env.ENQUIRY_FROM_EMAIL || 'orders@mallofdecor.in';
  const showroomTo = process.env.ENQUIRY_TO_EMAIL || 'mallofdecor.sales@gmail.com';

  try {
    const resend = new Resend(apiKey);
    const lines = [
      `Order Number: ${params.orderNumber}`,
      `Customer: ${params.customerName} (${params.customerPhone})`,
      `Payment: ${params.paymentMethod} (${params.paymentStatus})`,
      `Delivery: ${params.deliveryMethod}`,
      `Total: ${formatInrPrice(params.totalInr)}`,
      '',
      'Items:',
      ...params.itemsSummary,
    ].join('\n');

    await resend.emails.send({
      from,
      to: [showroomTo],
      subject: `New Mall of Decor Order ${params.orderNumber} — ${formatInrPrice(params.totalInr)}`,
      text: lines,
    });

    if (params.customerEmail && params.customerEmail.includes('@')) {
      await resend.emails.send({
        from,
        to: [params.customerEmail],
        subject: `Order Confirmed: ${params.orderNumber} | Mall of Decor`,
        text: `Thank you for shopping with Mall of Decor (Mavoor Road - Kottoli Kozhikode).\n\n${lines}`,
      });
    }
  } catch {
    // Non-fatal email failure should not reject a valid placed order
  }
}
