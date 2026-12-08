import { NextResponse } from 'next/server';
import { getCustomerSession } from '@/lib/auth';
import { dbQuery } from '@/lib/db';

interface CustomerOrderRow {
  id: number;
  order_number: string;
  order_token: string;
  delivery_method: string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  subtotal_inr: number;
  shipping_inr: number;
  total_inr: number;
  created_at: string;
}

interface CustomerOrderItemRow {
  order_id: number;
  product_slug: string;
  product_name: string;
  image_url: string;
  unit_price_inr: number;
  quantity: number;
  line_total_inr: number;
}

export async function GET() {
  const customer = await getCustomerSession();
  if (!customer) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const ordersRes = await dbQuery<CustomerOrderRow>(
    `SELECT id, order_number, order_token, delivery_method, payment_method,
            payment_status, order_status, subtotal_inr, shipping_inr, total_inr, created_at::text
     FROM portal_orders
     WHERE customer_id = $1
     ORDER BY created_at DESC
     LIMIT 50`,
    [customer.id],
  );

  const orderIds = ordersRes.rows.map((row) => row.id);
  const itemsByOrderId = new Map<number, CustomerOrderItemRow[]>();

  if (orderIds.length > 0) {
    const itemsRes = await dbQuery<CustomerOrderItemRow>(
      `SELECT order_id, product_slug, product_name, image_url,
              unit_price_inr, quantity, line_total_inr
       FROM portal_order_items
       WHERE order_id = ANY($1::int[])
       ORDER BY id ASC`,
      [orderIds],
    );
    for (const item of itemsRes.rows) {
      const list = itemsByOrderId.get(item.order_id) ?? [];
      list.push(item);
      itemsByOrderId.set(item.order_id, list);
    }
  }

  const orders = ordersRes.rows.map((order) => ({
    orderNumber: order.order_number,
    orderToken: order.order_token,
    deliveryMethod: order.delivery_method,
    paymentMethod: order.payment_method,
    paymentStatus: order.payment_status,
    orderStatus: order.order_status,
    subtotalInr: order.subtotal_inr,
    shippingInr: order.shipping_inr,
    totalInr: order.total_inr,
    createdAt: order.created_at,
    items: (itemsByOrderId.get(order.id) ?? []).map((item) => ({
      productSlug: item.product_slug,
      productName: item.product_name,
      imageUrl: item.image_url,
      unitPriceInr: item.unit_price_inr,
      quantity: item.quantity,
      lineTotalInr: item.line_total_inr,
    })),
  }));

  return NextResponse.json({ orders });
}
