import { NextResponse } from 'next/server';
import { z } from 'zod';
import { revalidateStorefrontPaths } from '@/hooks/revalidate';
import { invalidateAdminCache } from '@/lib/admin-cache';
import { requirePortalRole } from '@/lib/auth';
import { dbQuery, dbTransaction } from '@/lib/db';

const updateOrderSchema = z.object({
  id: z.number().int().positive(),
  orderStatus: z.enum(['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled']),
});

export async function GET() {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [ordersRes, itemsRes] = await Promise.all([
    dbQuery(
      `SELECT id, order_number, customer_name, customer_phone, customer_email,
              address_line, city, state, pincode, notes,
              delivery_method, payment_method, payment_status, order_status,
              subtotal_inr, shipping_inr, total_inr, created_at::text
       FROM portal_orders
       ORDER BY created_at DESC
       LIMIT 150`,
    ),
    dbQuery(
      `SELECT order_id, product_slug, product_name, unit_price_inr, quantity, line_total_inr
       FROM portal_order_items
       ORDER BY id ASC`,
    ),
  ]);

  const itemsByOrder = new Map<number, typeof itemsRes.rows>();
  for (const row of itemsRes.rows) {
    const orderId = Number(row.order_id);
    const list = itemsByOrder.get(orderId) ?? [];
    list.push(row);
    itemsByOrder.set(orderId, list);
  }

  const orders = ordersRes.rows.map((order) => ({
    ...order,
    items: itemsByOrder.get(Number(order.id)) ?? [],
  }));

  return NextResponse.json({ orders });
}

export async function PATCH(request: Request) {
  const user = await requirePortalRole(['admin', 'editor']);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = updateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid order update.' }, { status: 400 });
    }

    const { id, orderStatus } = parsed.data;
    let stockRestored = false;

    await dbTransaction(async (client) => {
      const currentRes = await client.query<{ order_status: string; stock_deducted: boolean }>(
        'SELECT order_status, stock_deducted FROM portal_orders WHERE id = $1 FOR UPDATE',
        [id],
      );
      const current = currentRes.rows[0];
      if (!current) {
        throw new Error('Order not found.');
      }

      if (
        orderStatus === 'cancelled' &&
        current.order_status !== 'cancelled' &&
        current.stock_deducted
      ) {
        const itemsRes = await client.query<{ product_id: number | null; quantity: number }>(
          'SELECT product_id, quantity FROM portal_order_items WHERE order_id = $1',
          [id],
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
         SET order_status = $1,
             stock_deducted = CASE WHEN $1 = 'cancelled' THEN FALSE ELSE stock_deducted END,
             updated_at = NOW()
         WHERE id = $2`,
        [orderStatus, id],
      );
    });

    invalidateAdminCache();
    if (stockRestored) {
      revalidateStorefrontPaths(['/', '/products']);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unable to update order.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
