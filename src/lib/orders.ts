import crypto from 'node:crypto';
import { Resend } from 'resend';
import { content } from '@/content/site';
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

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export interface OrderReceiptLineItem {
  productName: string;
  quantity: number;
  unitPriceInr: number;
  lineTotalInr: number;
}

export async function sendOrderEmailNotification(params: {
  orderNumber: string;
  receiptUrl: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  paymentLabel: string;
  deliveryLabel: string;
  destinationText: string;
  isShowroomPickup: boolean;
  subtotalInr: number;
  shippingInr: number;
  totalInr: number;
  items: OrderReceiptLineItem[];
}): Promise<{ customerSent: boolean; showroomSent: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey.includes('placeholder')) {
    return { customerSent: false, showroomSent: false };
  }
  const from = process.env.ENQUIRY_FROM_EMAIL || 'Mall of Decor <onboarding@resend.dev>';
  const showroomTo = process.env.ENQUIRY_TO_EMAIL || content.contact.email;

  const textItems = params.items.map(
    (item) =>
      `- ${item.productName} × ${item.quantity} (${formatInrPrice(item.unitPriceInr)}) = ${formatInrPrice(item.lineTotalInr)}`,
  );

  const plainLines = [
    params.isShowroomPickup
      ? `Showroom Pickup Confirmation & Receipt — ${params.orderNumber}`
      : `Order Confirmation & Receipt — ${params.orderNumber}`,
    `Customer: ${params.customerName} (${params.customerPhone})`,
    `Fulfillment: ${params.deliveryLabel}`,
    `Payment: ${params.paymentLabel}`,
    `Destination / Showroom: ${params.destinationText}`,
    ...(params.isShowroomPickup
      ? [
          `Showroom Timings: ${content.contact.hoursValue}`,
          `Showroom Phone / WhatsApp: +${content.contact.whatsappDigits}`,
        ]
      : []),
    '',
    'Receipt Items:',
    ...textItems,
    '',
    `Subtotal: ${formatInrPrice(params.subtotalInr)}`,
    `Shipping / Pickup: ${params.shippingInr === 0 ? 'Free' : formatInrPrice(params.shippingInr)}`,
    `Total Payable: ${formatInrPrice(params.totalInr)}`,
    '',
    `Online Receipt: ${params.receiptUrl}`,
  ].join('\n');

  const htmlRows = params.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #eceae4;color:#1d1d1f;font-size:13px;">${escapeHtml(item.productName)}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #eceae4;color:#6e6e73;font-size:13px;text-align:center;">${item.quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #eceae4;color:#1d1d1f;font-size:13px;text-align:right;font-weight:600;">${escapeHtml(formatInrPrice(item.lineTotalInr))}</td>
      </tr>`,
    )
    .join('');

  const htmlReceipt = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#fbfbfd;color:#1d1d1f;">
      <div style="background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;padding:24px;">
        <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#9a7b16;">
          ${escapeHtml(content.brand.name)}
        </p>
        <h1 style="margin:8px 0 6px;font-size:22px;color:#1d1d1f;">
          ${
            params.isShowroomPickup
              ? `Showroom Pickup Confirmed — ${escapeHtml(params.orderNumber)}`
              : `Order Receipt — ${escapeHtml(params.orderNumber)}`
          }
        </h1>
        <p style="margin:0 0 18px;font-size:14px;color:#6e6e73;">
          Thank you, ${escapeHtml(params.customerName)}. Please keep this confirmation receipt for your records.
        </p>
        <table style="width:100%;border-collapse:collapse;background:#faf9f6;border-radius:12px;margin-bottom:18px;">
          <tr>
            <td style="padding:10px 14px;font-size:12px;color:#6e6e73;"><strong>Order Number:</strong> ${escapeHtml(params.orderNumber)}</td>
            <td style="padding:10px 14px;font-size:12px;color:#6e6e73;"><strong>Payment:</strong> ${escapeHtml(params.paymentLabel)}</td>
          </tr>
          <tr>
            <td style="padding:10px 14px;font-size:12px;color:#6e6e73;"><strong>Method:</strong> ${escapeHtml(params.deliveryLabel)}</td>
            <td style="padding:10px 14px;font-size:12px;color:#6e6e73;"><strong>Phone:</strong> ${escapeHtml(params.customerPhone)}</td>
          </tr>
          <tr>
            <td colspan="2" style="padding:10px 14px;font-size:12px;color:#1d1d1f;">
              <strong>${params.isShowroomPickup ? 'Pickup Showroom:' : 'Destination:'}</strong> ${escapeHtml(params.destinationText)}
              ${
                params.isShowroomPickup
                  ? `<br/><span style="color:#6e6e73;">Hours: ${escapeHtml(content.contact.hoursValue)}</span>`
                  : ''
              }
            </td>
          </tr>
        </table>
        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
          <thead>
            <tr>
              <th style="text-align:left;padding:8px;border-bottom:2px solid #e5e7eb;font-size:11px;text-transform:uppercase;color:#6e6e73;">Item</th>
              <th style="text-align:center;padding:8px;border-bottom:2px solid #e5e7eb;font-size:11px;text-transform:uppercase;color:#6e6e73;">Qty</th>
              <th style="text-align:right;padding:8px;border-bottom:2px solid #e5e7eb;font-size:11px;text-transform:uppercase;color:#6e6e73;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${htmlRows}
          </tbody>
        </table>
        <div style="border-top:1px solid #e5e7eb;padding-top:12px;font-size:13px;">
          <p style="margin:4px 0;color:#6e6e73;">Subtotal: <strong style="float:right;color:#1d1d1f;">${escapeHtml(formatInrPrice(params.subtotalInr))}</strong></p>
          <p style="margin:4px 0;color:#6e6e73;">Shipping / Pickup: <strong style="float:right;color:#15803d;">${params.shippingInr === 0 ? 'Free' : escapeHtml(formatInrPrice(params.shippingInr))}</strong></p>
          <p style="margin:10px 0 0;font-size:16px;font-weight:700;color:#1d1d1f;">Total: <span style="float:right;">${escapeHtml(formatInrPrice(params.totalInr))}</span></p>
        </div>
        <div style="margin-top:22px;">
          <a href="${escapeHtml(params.receiptUrl)}" style="display:inline-block;background:#1d1d1f;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:999px;font-size:12px;font-weight:600;">
            View Online Receipt
          </a>
        </div>
      </div>
    </div>
  `;

  let showroomSent = false;
  let customerSent = false;
  const resend = new Resend(apiKey);

  try {
    const showroomResult = await resend.emails.send({
      from,
      to: [showroomTo],
      subject: params.isShowroomPickup
        ? `Showroom Pickup Order ${params.orderNumber} — ${formatInrPrice(params.totalInr)}`
        : `New Mall of Decor Order ${params.orderNumber} — ${formatInrPrice(params.totalInr)}`,
      text: plainLines,
      html: htmlReceipt,
    });
    showroomSent = !showroomResult.error;
  } catch {
    showroomSent = false;
  }

  if (params.customerEmail && params.customerEmail.includes('@')) {
    try {
      const customerResult = await resend.emails.send({
        from,
        to: [params.customerEmail],
        subject: params.isShowroomPickup
          ? `Showroom Pickup Confirmation & Receipt: ${params.orderNumber} | Mall of Decor`
          : `Order Receipt: ${params.orderNumber} | Mall of Decor`,
        text: plainLines,
        html: htmlReceipt,
      });
      customerSent = !customerResult.error;
    } catch {
      customerSent = false;
    }
  }

  return { customerSent, showroomSent };
}
