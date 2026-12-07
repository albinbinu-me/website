import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { z } from 'zod';
import { revalidateStorefrontPaths } from '@/hooks/revalidate';
import { calculateShippingInr, isQuoteOnlyCategory } from '@/lib/commerce';
import { dbTransaction } from '@/lib/db';
import { generateOrderNumber, generateOrderToken, sendOrderEmailNotification } from '@/lib/orders';

class OrderRouteError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2),
  customerPhone: z.string().trim().min(7).max(20),
  customerEmail: z.string().trim().email().optional().or(z.literal('')),
  addressLine: z.string().trim().max(300).optional().default(''),
  city: z.string().trim().max(100).optional().default(''),
  state: z.string().trim().max(100).optional().default('Kerala'),
  pincode: z.string().trim().max(12).optional().default(''),
  notes: z.string().trim().max(400).optional().default(''),
  deliveryMethod: z.enum(['kozhikode_local', 'india_courier', 'showroom_pickup']),
  paymentMethod: z.enum(['razorpay', 'cod']),
  items: z
    .array(
      z.object({
        slug: z.string().trim().min(1),
        quantity: z.number().int().min(1).max(25),
      }),
    )
    .min(1)
    .max(30),
});

interface LockedProductRow {
  id: number;
  name: string;
  slug: string;
  category_slug: string;
  images_json: Array<{ url: string; alt: string }>;
  price: number | null;
  status: 'available' | 'sold_out';
  stock_qty: number | null;
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please verify your contact, address, and cart items.' },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const digitsOnly = input.customerPhone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      return NextResponse.json(
        { error: 'Please provide a valid 10-digit phone number.' },
        { status: 400 },
      );
    }

    if (
      input.deliveryMethod !== 'showroom_pickup' &&
      (!input.addressLine.trim() || !input.city.trim() || !input.pincode.trim())
    ) {
      return NextResponse.json(
        { error: 'Delivery address, city, and PIN code are required for home delivery.' },
        { status: 400 },
      );
    }

    const razorpayKeyId =
      process.env.RAZORPAY_KEY_ID ?? process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? '';
    const razorpaySecret = process.env.RAZORPAY_KEY_SECRET ?? '';
    if (input.paymentMethod === 'razorpay' && (!razorpayKeyId || !razorpaySecret)) {
      return NextResponse.json(
        {
          error:
            'Online payment gateway is not configured yet. Please select Cash on Delivery or Showroom Pickup.',
        },
        { status: 401 },
      );
    }

    // Consolidate duplicate slugs safely
    const qtyBySlug = new Map<string, number>();
    for (const entry of input.items) {
      qtyBySlug.set(entry.slug, (qtyBySlug.get(entry.slug) ?? 0) + entry.quantity);
    }

    const orderNumber = generateOrderNumber();
    const orderToken = generateOrderToken();

    const created = await dbTransaction(async (client) => {
      const slugs = Array.from(qtyBySlug.keys());
      const productsRes = await client.query<LockedProductRow>(
        `SELECT id, name, slug, category_slug, images_json, price, status, stock_qty
         FROM portal_products
         WHERE slug = ANY($1::text[])
         ORDER BY id ASC
         FOR UPDATE`,
        [slugs],
      );

      const bySlug = new Map(productsRes.rows.map((row) => [row.slug, row]));
      let subtotalInr = 0;
      let soldOutTriggered = false;
      const lineItems: Array<{
        productId: number;
        slug: string;
        name: string;
        imageUrl: string;
        unitPriceInr: number;
        quantity: number;
        lineTotalInr: number;
      }> = [];

      for (const [slug, quantity] of qtyBySlug.entries()) {
        const product = bySlug.get(slug);
        if (!product) {
          throw new Error(`Product "${slug}" was not found in the catalog.`);
        }
        if (isQuoteOnlyCategory(product.category_slug)) {
          throw new Error(`"${product.name}" requires custom showroom measurement via WhatsApp.`);
        }
        if (product.status !== 'available') {
          throw new Error(`"${product.name}" is currently sold out.`);
        }
        if (typeof product.price !== 'number' || product.price <= 0) {
          throw new Error(`"${product.name}" requires custom pricing enquiry.`);
        }
        const currentStock = typeof product.stock_qty === 'number' ? product.stock_qty : 15;
        if (currentStock < quantity) {
          throw new Error(`Only ${currentStock} left in stock for "${product.name}".`);
        }

        const nextStock = currentStock - quantity;
        const nextStatus = nextStock <= 0 ? 'sold_out' : 'available';
        if (nextStatus === 'sold_out') {
          soldOutTriggered = true;
        }

        await client.query(
          'UPDATE portal_products SET stock_qty = $1, status = $2, updated_at = NOW() WHERE id = $3',
          [nextStock, nextStatus, product.id],
        );

        const lineTotalInr = product.price * quantity;
        subtotalInr += lineTotalInr;
        lineItems.push({
          productId: product.id,
          slug: product.slug,
          name: product.name,
          imageUrl: Array.isArray(product.images_json) ? (product.images_json[0]?.url ?? '') : '',
          unitPriceInr: product.price,
          quantity,
          lineTotalInr,
        });
      }

      const shippingInr = calculateShippingInr(input.deliveryMethod, input.city, input.pincode);
      const totalInr = subtotalInr + shippingInr;
      const amountPaise = Math.round(totalInr * 100);

      if (amountPaise < 100) {
        throw new OrderRouteError('Minimum order amount is ₹1 (100 paise).', 400);
      }

      let razorpayOrderId = '';
      if (input.paymentMethod === 'razorpay') {
        try {
          const razorpay = new Razorpay({
            key_id: razorpayKeyId,
            key_secret: razorpaySecret,
          });
          const rzpOrder = await razorpay.orders.create({
            amount: amountPaise,
            currency: 'INR',
            receipt: orderNumber,
            notes: {
              customer_name: input.customerName,
              customer_phone: input.customerPhone,
            },
          });
          if (!rzpOrder?.id) {
            throw new OrderRouteError('Invalid payment order response from Razorpay.', 500);
          }
          razorpayOrderId = rzpOrder.id;
        } catch (rzpErr) {
          if (rzpErr instanceof OrderRouteError) {
            throw rzpErr;
          }
          const sdkErr = rzpErr as { statusCode?: number; error?: { description?: string } };
          if (sdkErr?.statusCode === 401) {
            throw new OrderRouteError(
              'Razorpay authentication failed. Please check API credentials.',
              401,
            );
          }
          throw new OrderRouteError(
            sdkErr?.error?.description ||
              'Unable to initialize Razorpay payment session. Please try again.',
            500,
          );
        }
      }

      const initialPaymentStatus = input.paymentMethod === 'cod' ? 'cod_pending' : 'pending';
      const initialOrderStatus = input.paymentMethod === 'cod' ? 'confirmed' : 'pending';

      const orderRes = await client.query<{ id: number }>(
        `INSERT INTO portal_orders (
           order_number, order_token, customer_name, customer_phone, customer_email,
           address_line, city, state, pincode, notes,
           delivery_method, payment_method, payment_status, order_status,
           subtotal_inr, shipping_inr, total_inr, razorpay_order_id
         ) VALUES (
           $1, $2, $3, $4, $5,
           $6, $7, $8, $9, $10,
           $11, $12, $13, $14,
           $15, $16, $17, $18
         ) RETURNING id`,
        [
          orderNumber,
          orderToken,
          input.customerName,
          input.customerPhone,
          input.customerEmail ?? '',
          input.addressLine,
          input.city,
          input.state || 'Kerala',
          input.pincode,
          input.notes,
          input.deliveryMethod,
          input.paymentMethod,
          initialPaymentStatus,
          initialOrderStatus,
          subtotalInr,
          shippingInr,
          totalInr,
          razorpayOrderId,
        ],
      );

      const orderId = orderRes.rows[0]?.id;
      if (!orderId) {
        throw new Error('Unable to save order.');
      }

      for (const item of lineItems) {
        await client.query(
          `INSERT INTO portal_order_items (
             order_id, product_id, product_slug, product_name, image_url,
             unit_price_inr, quantity, line_total_inr
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            orderId,
            item.productId,
            item.slug,
            item.name,
            item.imageUrl,
            item.unitPriceInr,
            item.quantity,
            item.lineTotalInr,
          ],
        );
      }

      return {
        subtotalInr,
        shippingInr,
        totalInr,
        razorpayOrderId,
        soldOutTriggered,
        lineItems,
      };
    });

    if (created.soldOutTriggered) {
      revalidateStorefrontPaths(['/', '/products']);
    }

    if (input.paymentMethod === 'cod') {
      void sendOrderEmailNotification({
        orderNumber,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail ?? '',
        paymentMethod: 'Cash on Delivery',
        paymentStatus: 'cod_pending',
        deliveryMethod: input.deliveryMethod,
        totalInr: created.totalInr,
        itemsSummary: created.lineItems.map(
          (i) => `- ${i.name} × ${i.quantity} (₹${i.lineTotalInr})`,
        ),
      });
    }

    return NextResponse.json(
      {
        orderNumber,
        orderToken,
        order_id: created.razorpayOrderId || null,
        amount: created.totalInr * 100,
        currency: 'INR',
        subtotalInr: created.subtotalInr,
        shippingInr: created.shippingInr,
        totalInr: created.totalInr,
        paymentMethod: input.paymentMethod,
        razorpayOrderId: created.razorpayOrderId || null,
        razorpayKeyId: input.paymentMethod === 'razorpay' ? razorpayKeyId : null,
      },
      { status: 201 },
    );
  } catch (error) {
    const status = error instanceof OrderRouteError ? error.statusCode : 400;
    const msg = error instanceof Error ? error.message : 'Unable to process order right now.';
    return NextResponse.json({ error: msg }, { status });
  }
}
