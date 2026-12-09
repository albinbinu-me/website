import crypto from 'node:crypto';
import { Resend } from 'resend';
import { content } from '@/content/site';
import { revalidateStorefrontPaths } from '@/hooks/revalidate';
import { dbTransaction } from '@/lib/db';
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
}): Promise<{ customerSent: boolean; showroomSent: boolean; customerError?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  if (!apiKey || apiKey.includes('placeholder')) {
    return {
      customerSent: false,
      showroomSent: false,
      customerError: 'Email service (RESEND_API_KEY) is not configured.',
    };
  }
  const from = (process.env.ENQUIRY_FROM_EMAIL || 'Mall of Decor <onboarding@resend.dev>').trim();
  const showroomTo = (process.env.ENQUIRY_TO_EMAIL || content.contact.email).trim();
  const cleanCustomerEmail = params.customerEmail.trim();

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
  let customerError: string | undefined;
  const resend = new Resend(apiKey);

  try {
    const showroomResult = await resend.emails.send({
      from,
      to: [showroomTo],
      replyTo: cleanCustomerEmail.includes('@') ? cleanCustomerEmail : undefined,
      subject: params.isShowroomPickup
        ? `Showroom Pickup Order ${params.orderNumber} — ${formatInrPrice(params.totalInr)}`
        : `New Mall of Decor Order ${params.orderNumber} — ${formatInrPrice(params.totalInr)}`,
      text: plainLines,
      html: htmlReceipt,
    });
    if (showroomResult.error) {
      console.error('Resend showroom order email error:', showroomResult.error);
      showroomSent = false;
    } else {
      showroomSent = true;
    }
  } catch (err) {
    console.error('Resend showroom order email threw:', err);
    showroomSent = false;
  }

  if (cleanCustomerEmail && cleanCustomerEmail.includes('@')) {
    try {
      const customerResult = await resend.emails.send({
        from,
        to: [cleanCustomerEmail],
        replyTo: showroomTo,
        subject: params.isShowroomPickup
          ? `Showroom Pickup Confirmation & Receipt: ${params.orderNumber} | Mall of Decor`
          : `Order Receipt: ${params.orderNumber} | Mall of Decor`,
        text: plainLines,
        html: htmlReceipt,
      });
      if (customerResult.error) {
        console.error('Resend customer receipt email error:', customerResult.error);
        customerSent = false;
        const rawErrMsg = customerResult.error.message || '';
        if (
          /@resend\.dev/i.test(from) ||
          rawErrMsg.toLowerCase().includes('only send testing emails') ||
          rawErrMsg.toLowerCase().includes('verify a domain')
        ) {
          customerError = 'sandbox_domain';
        } else {
          customerError = 'send_failed';
        }
      } else {
        customerSent = true;
      }
    } catch (err) {
      console.error('Resend customer receipt email threw:', err);
      customerSent = false;
      customerError = 'send_failed';
    }
  }

  return { customerSent, showroomSent, customerError };
}

export async function markOrderPaidByOrderNumber(
  orderNumber: string,
  razorpayPaymentId = '',
): Promise<{ paid: boolean; customerEmailSent: boolean; customerEmailError?: string }> {
  let soldOutTriggered = false;

  const settled = await dbTransaction(async (client) => {
    const orderRes = await client.query<{
      id: number;
      order_token: string;
      customer_name: string;
      customer_phone: string;
      customer_email: string;
      address_line: string;
      city: string;
      state: string;
      pincode: string;
      delivery_method: string;
      payment_method: string;
      payment_status: string;
      stock_deducted: boolean;
      subtotal_inr: number;
      shipping_inr: number;
      total_inr: number;
    }>(
      `SELECT id, order_token, customer_name, customer_phone, customer_email,
              address_line, city, state, pincode, delivery_method, payment_method,
              payment_status, stock_deducted, subtotal_inr, shipping_inr, total_inr
       FROM portal_orders
       WHERE order_number = $1
       FOR UPDATE`,
      [orderNumber],
    );

    const order = orderRes.rows[0];
    if (!order) {
      return null;
    }

    if (order.payment_status === 'paid') {
      return { order, alreadyPaid: true, items: [] as OrderReceiptLineItem[] };
    }

    const itemsRes = await client.query<{
      product_id: number | null;
      productName: string;
      quantity: number;
      unitPriceInr: number;
      lineTotalInr: number;
    }>(
      `SELECT product_id, product_name AS "productName", quantity,
              unit_price_inr AS "unitPriceInr", line_total_inr AS "lineTotalInr"
       FROM portal_order_items
       WHERE order_id = $1
       ORDER BY id ASC`,
      [order.id],
    );

    if (!order.stock_deducted) {
      const productIds = Array.from(
        new Set(
          itemsRes.rows
            .map((row) => row.product_id)
            .filter((id): id is number => typeof id === 'number' && id > 0),
        ),
      ).sort((a, b) => a - b);

      if (productIds.length > 0) {
        const productsRes = await client.query<{ id: number; stock_qty: number | null }>(
          `SELECT id, stock_qty
           FROM portal_products
           WHERE id = ANY($1::int[])
           ORDER BY id ASC
           FOR UPDATE`,
          [productIds],
        );
        const stockMap = new Map(
          productsRes.rows.map((p) => [p.id, typeof p.stock_qty === 'number' ? p.stock_qty : 15]),
        );

        for (const item of itemsRes.rows) {
          if (!item.product_id) {
            continue;
          }
          const currentStock = stockMap.get(item.product_id) ?? 15;
          const nextStock = Math.max(0, currentStock - item.quantity);
          stockMap.set(item.product_id, nextStock);
          const nextStatus = nextStock <= 0 ? 'sold_out' : 'available';
          if (nextStatus === 'sold_out') {
            soldOutTriggered = true;
          }

          await client.query(
            `UPDATE portal_products
             SET stock_qty = $1, status = $2, updated_at = NOW()
             WHERE id = $3`,
            [nextStock, nextStatus, item.product_id],
          );
        }
      }
    }

    await client.query(
      `UPDATE portal_orders
       SET payment_status = 'paid',
           order_status = CASE WHEN order_status = 'pending' THEN 'confirmed' ELSE order_status END,
           stock_deducted = TRUE,
           razorpay_payment_id = CASE WHEN $1 <> '' THEN $1 ELSE razorpay_payment_id END,
           updated_at = NOW()
       WHERE id = $2`,
      [razorpayPaymentId, order.id],
    );

    return {
      order,
      alreadyPaid: false,
      items: itemsRes.rows.map((row) => ({
        productName: row.productName,
        quantity: row.quantity,
        unitPriceInr: row.unitPriceInr,
        lineTotalInr: row.lineTotalInr,
      })),
    };
  });

  if (!settled) {
    return { paid: false, customerEmailSent: false };
  }
  if (settled.alreadyPaid) {
    return { paid: true, customerEmailSent: false };
  }

  if (soldOutTriggered) {
    revalidateStorefrontPaths(['/', '/products']);
  }

  const { order, items } = settled;
  const isShowroomPickup =
    order.delivery_method === 'showroom_pickup' || order.payment_method === 'showroom_pickup';
  const deliveryLabel =
    order.delivery_method === 'showroom_pickup'
      ? content.checkoutPage.deliveryPickupTitle
      : order.delivery_method === 'kozhikode_local'
        ? content.checkoutPage.deliveryKozhikodeTitle
        : content.checkoutPage.deliveryCourierTitle;
  const paymentLabel =
    order.payment_method === 'razorpay'
      ? content.checkoutPage.paymentRazorpayTitle
      : content.checkoutPage.paymentShowroomTitle;
  const destinationText = isShowroomPickup
    ? content.contact.addressLine1
    : [order.address_line, order.city, order.state, order.pincode].filter(Boolean).join(', ');

  const siteOrigin = (process.env.NEXT_PUBLIC_SITE_URL || content.brand.domain).replace(/\/+$/, '');
  const receiptUrl = `${siteOrigin}/orders/${encodeURIComponent(orderNumber)}?token=${encodeURIComponent(order.order_token)}`;

  const emailRes = await sendOrderEmailNotification({
    orderNumber,
    receiptUrl,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    customerEmail: order.customer_email,
    paymentLabel: `${paymentLabel} (Paid)`,
    deliveryLabel,
    destinationText,
    isShowroomPickup,
    subtotalInr: order.subtotal_inr,
    shippingInr: order.shipping_inr,
    totalInr: order.total_inr,
    items,
  });

  return {
    paid: true,
    customerEmailSent: emailRes.customerSent,
    customerEmailError: emailRes.customerError,
  };
}

export async function resendOrderReceiptEmail(params: {
  orderNumber: string;
  overrideEmail?: string;
}): Promise<{
  found: boolean;
  customerSent: boolean;
  showroomSent: boolean;
  customerError?: string;
  recipientEmail: string;
}> {
  const { orderNumber, overrideEmail } = params;
  const loaded = await dbTransaction(async (client) => {
    const orderRes = await client.query<{
      id: number;
      order_number: string;
      order_token: string;
      customer_name: string;
      customer_phone: string;
      customer_email: string;
      address_line: string;
      city: string;
      state: string;
      pincode: string;
      delivery_method: string;
      payment_method: string;
      payment_status: string;
      subtotal_inr: number;
      shipping_inr: number;
      total_inr: number;
    }>(
      `SELECT id, order_number, order_token, customer_name, customer_phone, customer_email,
              address_line, city, state, pincode, delivery_method, payment_method,
              payment_status, subtotal_inr, shipping_inr, total_inr
       FROM portal_orders
       WHERE order_number = $1
       LIMIT 1`,
      [orderNumber],
    );
    const order = orderRes.rows[0];
    if (!order) {
      return null;
    }

    const cleanOverride = (overrideEmail ?? '').trim().toLowerCase();
    let finalEmail = order.customer_email.trim();
    if (cleanOverride && cleanOverride.includes('@')) {
      finalEmail = cleanOverride;
      if (!order.customer_email.trim()) {
        await client.query(
          'UPDATE portal_orders SET customer_email = $1, updated_at = NOW() WHERE id = $2',
          [cleanOverride, order.id],
        );
      }
    }

    const itemsRes = await client.query<{
      productName: string;
      quantity: number;
      unitPriceInr: number;
      lineTotalInr: number;
    }>(
      `SELECT product_name AS "productName", quantity,
              unit_price_inr AS "unitPriceInr", line_total_inr AS "lineTotalInr"
       FROM portal_order_items
       WHERE order_id = $1
       ORDER BY id ASC`,
      [order.id],
    );

    return { order, finalEmail, items: itemsRes.rows };
  });

  if (!loaded) {
    return {
      found: false,
      customerSent: false,
      showroomSent: false,
      recipientEmail: '',
    };
  }

  const { order, finalEmail, items } = loaded;
  const isShowroomPickup =
    order.delivery_method === 'showroom_pickup' || order.payment_method === 'showroom_pickup';
  const deliveryLabel =
    order.delivery_method === 'showroom_pickup'
      ? content.checkoutPage.deliveryPickupTitle
      : order.delivery_method === 'kozhikode_local'
        ? content.checkoutPage.deliveryKozhikodeTitle
        : content.checkoutPage.deliveryCourierTitle;
  const basePaymentLabel =
    order.payment_method === 'razorpay'
      ? content.checkoutPage.paymentRazorpayTitle
      : content.checkoutPage.paymentShowroomTitle;
  const paymentLabel =
    order.payment_status === 'paid' ? `${basePaymentLabel} (Paid)` : basePaymentLabel;
  const destinationText = isShowroomPickup
    ? content.contact.addressLine1
    : [order.address_line, order.city, order.state, order.pincode].filter(Boolean).join(', ');
  const siteOrigin = (process.env.NEXT_PUBLIC_SITE_URL || content.brand.domain).replace(/\/+$/, '');
  const receiptUrl = `${siteOrigin}/orders/${encodeURIComponent(order.order_number)}?token=${encodeURIComponent(order.order_token)}`;

  const emailRes = await sendOrderEmailNotification({
    orderNumber: order.order_number,
    receiptUrl,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    customerEmail: finalEmail,
    paymentLabel,
    deliveryLabel,
    destinationText,
    isShowroomPickup,
    subtotalInr: order.subtotal_inr,
    shippingInr: order.shipping_inr,
    totalInr: order.total_inr,
    items,
  });

  return {
    found: true,
    customerSent: emailRes.customerSent,
    showroomSent: emailRes.showroomSent,
    customerError: emailRes.customerError,
    recipientEmail: finalEmail,
  };
}

export async function markOrderFailedAndRestoreStock(orderNumber: string): Promise<void> {
  let stockRestored = false;

  await dbTransaction(async (client) => {
    const orderRes = await client.query<{
      id: number;
      payment_status: string;
      stock_deducted: boolean;
    }>(
      'SELECT id, payment_status, stock_deducted FROM portal_orders WHERE order_number = $1 FOR UPDATE',
      [orderNumber],
    );
    const order = orderRes.rows[0];
    if (!order || order.payment_status === 'paid' || order.payment_status === 'failed') {
      return;
    }

    if (order.stock_deducted) {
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
          stockRestored = true;
        }
      }
    }

    await client.query(
      `UPDATE portal_orders
       SET payment_status = 'failed',
           order_status = 'cancelled',
           stock_deducted = FALSE,
           updated_at = NOW()
       WHERE id = $1`,
      [order.id],
    );
  });

  if (stockRestored) {
    revalidateStorefrontPaths(['/', '/products']);
  }
}
