import { NextResponse } from 'next/server';
import { revalidateStorefrontPaths } from '@/hooks/revalidate';
import { getCustomerSession } from '@/lib/auth';
import { dbTransaction } from '@/lib/db';

export async function POST(
  _request: Request,
  context: { params: Promise<{ orderNumber: string }> },
) {
  const customer = await getCustomerSession();
  if (!customer) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const { orderNumber } = await context.params;
  if (!orderNumber) {
    return NextResponse.json({ error: 'Order number is required.' }, { status: 400 });
  }

  let stockRestored = false;

  const outcome = await dbTransaction(async (client) => {
    const orderRes = await client.query<{
      id: number;
      customer_id: number | null;
      payment_status: string;
      order_status: string;
      stock_deducted: boolean;
    }>(
      `SELECT id, customer_id, payment_status, order_status, stock_deducted
       FROM portal_orders
       WHERE order_number = $1
       FOR UPDATE`,
      [orderNumber],
    );

    const order = orderRes.rows[0];
    if (!order || order.customer_id !== customer.id) {
      return { status: 404 as const, error: 'Order not found.' };
    }
    if (order.payment_status === 'paid') {
      return {
        status: 400 as const,
        error: 'Paid orders cannot be self-cancelled online. Please contact our showroom.',
      };
    }
    if (order.order_status !== 'pending' && order.order_status !== 'confirmed') {
      return {
        status: 400 as const,
        error: 'This order can no longer be cancelled.',
      };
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
       SET order_status = 'cancelled',
           stock_deducted = FALSE,
           updated_at = NOW()
       WHERE id = $1`,
      [order.id],
    );

    return { status: 200 as const };
  });

  if (outcome.status !== 200) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }

  if (stockRestored) {
    revalidateStorefrontPaths(['/', '/products']);
  }

  return NextResponse.json({ ok: true });
}
