import { NextResponse } from 'next/server';
import { dbQuery } from '@/lib/db';
import { timingSafeEqualHex } from '@/lib/orders';

export async function GET(request: Request, context: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await context.params;
  const url = new URL(request.url);
  const token = url.searchParams.get('token') ?? '';

  if (!orderNumber || !token) {
    return NextResponse.json({ error: 'Order receipt token is required.' }, { status: 403 });
  }

  try {
    const orderRes = await dbQuery<{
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
      order_status: string;
      subtotal_inr: number;
      shipping_inr: number;
      total_inr: number;
      created_at: string;
    }>(
      `SELECT id, order_number, order_token, customer_name, customer_phone, customer_email,
              address_line, city, state, pincode, delivery_method, payment_method,
              payment_status, order_status, subtotal_inr, shipping_inr, total_inr, created_at::text
       FROM portal_orders
       WHERE order_number = $1
       LIMIT 1`,
      [orderNumber],
    );

    const order = orderRes.rows[0];
    if (!order || !timingSafeEqualHex(order.order_token, token)) {
      return NextResponse.json({ error: 'Order receipt not found.' }, { status: 404 });
    }

    const itemsRes = await dbQuery<{
      product_slug: string;
      product_name: string;
      image_url: string;
      unit_price_inr: number;
      quantity: number;
      line_total_inr: number;
    }>(
      `SELECT product_slug, product_name, image_url, unit_price_inr, quantity, line_total_inr
       FROM portal_order_items
       WHERE order_id = $1
       ORDER BY id ASC`,
      [order.id],
    );

    return NextResponse.json({
      order: {
        orderNumber: order.order_number,
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        customerEmail: order.customer_email,
        addressLine: order.address_line,
        city: order.city,
        state: order.state,
        pincode: order.pincode,
        deliveryMethod: order.delivery_method,
        paymentMethod: order.payment_method,
        paymentStatus: order.payment_status,
        orderStatus: order.order_status,
        subtotalInr: order.subtotal_inr,
        shippingInr: order.shipping_inr,
        totalInr: order.total_inr,
        createdAt: order.created_at,
      },
      items: itemsRes.rows,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to fetch order receipt.' }, { status: 500 });
  }
}
