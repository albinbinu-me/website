import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { z } from 'zod';
import { content } from '@/content/site';
import { sampleProducts } from '@/data/sample-catalog';
import { revalidateStorefrontPaths } from '@/hooks/revalidate';
import { invalidateAdminCache } from '@/lib/admin-cache';
import { getCustomerSession } from '@/lib/auth';
import { calculateShippingInr, isQuoteOnlyCategory, isShowroomPickupOrder } from '@/lib/commerce';
import { recordCustomerActivity } from '@/lib/customer-activity';
import { dbQuery, dbTransaction } from '@/lib/db';
import { generateOrderNumber, generateOrderToken, sendOrderEmailNotification } from '@/lib/orders';

class OrderRouteError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'OrderRouteError';
    this.statusCode = statusCode;
  }
}

function getRazorpayCredentials(): { enabled: boolean; keyId: string; keySecret: string } {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  return {
    enabled: Boolean(keyId && keySecret),
    keyId,
    keySecret,
  };
}

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2),
  customerPhone: z.string().trim().min(7).max(30),
  customerEmail: z.string().trim().max(160).optional().default(''),
  addressLine: z.string().trim().max(400).optional().default(''),
  city: z.string().trim().max(120).optional().default(''),
  state: z.string().trim().max(120).optional().default('Kerala'),
  pincode: z.string().trim().max(16).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
  saveAddress: z.boolean().optional().default(true),
  addressMeta: z
    .object({
      addressType: z.string().trim().max(30).optional(),
      recipientName: z.string().trim().max(100).optional(),
      recipientPhone: z.string().trim().max(30).optional(),
      alternatePhone: z.string().trim().max(30).optional(),
      houseNo: z.string().trim().max(100).optional(),
      building: z.string().trim().max(140).optional(),
      floor: z.string().trim().max(60).optional(),
      street: z.string().trim().max(200).optional(),
      area: z.string().trim().max(140).optional(),
      landmark: z.string().trim().max(140).optional(),
      district: z.string().trim().max(100).optional(),
      liftAvailable: z.union([z.boolean(), z.string().trim().max(30)]).optional(),
      vehicleAccess: z.string().trim().max(100).optional(),
      preferredTime: z.string().trim().max(100).optional(),
      deliveryInstructions: z.string().trim().max(400).optional(),
    })
    .passthrough()
    .optional(),
  deliveryMethod: z.enum(['showroom_pickup', 'kozhikode_local', 'india_courier']),
  paymentMethod: z.enum(['razorpay', 'showroom_pickup']),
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
    const customer = await getCustomerSession();
    if (!customer) {
      return NextResponse.json({ error: content.checkoutPage.authRequiredError }, { status: 401 });
    }

    const body: unknown = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      const issueMsg = parsed.error.issues[0]?.message;
      return NextResponse.json(
        { error: issueMsg || 'Please verify your contact, address, and cart items.' },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const submittedEmail = (input.customerEmail ?? '').trim().toLowerCase();
    const verifiedEmail = submittedEmail || customer.email;
    const effectiveDeliveryMethod =
      input.paymentMethod === 'showroom_pickup' ? 'showroom_pickup' : input.deliveryMethod;
    const isShowroomPickup = isShowroomPickupOrder(effectiveDeliveryMethod, input.paymentMethod);

    const digitsOnly = input.customerPhone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      return NextResponse.json(
        { error: content.checkoutPage.validationPhoneInvalid },
        { status: 400 },
      );
    }

    if (submittedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submittedEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (isShowroomPickup && (!verifiedEmail || !verifiedEmail.includes('@'))) {
      return NextResponse.json(
        { error: content.checkoutPage.validationEmailRequiredForPickup },
        { status: 400 },
      );
    }

    if (
      !isShowroomPickup &&
      (!input.addressLine.trim() || !input.city.trim() || input.pincode.trim().length < 6)
    ) {
      return NextResponse.json(
        { error: content.checkoutPage.validationAddressRequired },
        { status: 400 },
      );
    }

    const recentCountRes = await dbQuery<{ cnt: number }>(
      `SELECT COUNT(*)::int AS cnt
       FROM portal_orders
       WHERE customer_id = $1 AND created_at > NOW() - INTERVAL '10 minutes'`,
      [customer.id],
    );
    if ((recentCountRes.rows[0]?.cnt ?? 0) >= 4) {
      return NextResponse.json({ error: content.checkoutPage.rateLimitError }, { status: 429 });
    }

    if (input.paymentMethod === 'showroom_pickup') {
      const activePickupRes = await dbQuery<{ cnt: number }>(
        `SELECT COUNT(*)::int AS cnt
         FROM portal_orders
         WHERE customer_id = $1
           AND payment_method = 'showroom_pickup'
           AND payment_status = 'pending'
           AND order_status IN ('pending', 'confirmed')`,
        [customer.id],
      );
      if ((activePickupRes.rows[0]?.cnt ?? 0) >= 2) {
        return NextResponse.json({ error: content.checkoutPage.pickupLimitError }, { status: 400 });
      }
    }

    const razorpayCfg = getRazorpayCredentials();
    if (input.paymentMethod === 'razorpay' && !razorpayCfg.enabled) {
      return NextResponse.json(
        { error: content.checkoutPage.paymentRazorpayUnavailable },
        { status: 400 },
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
      let productsRes = await client.query<LockedProductRow>(
        `SELECT id, name, slug, category_slug, images_json, price, status, stock_qty
         FROM portal_products
         WHERE slug = ANY($1::text[])
         ORDER BY id ASC
         FOR UPDATE`,
        [slugs],
      );

      let bySlug = new Map(productsRes.rows.map((row) => [row.slug, row]));
      const missingSlugs = slugs.filter((s) => !bySlug.has(s));
      if (missingSlugs.length > 0) {
        for (const missingSlug of missingSlugs) {
          const sampleProd = sampleProducts.find((sp) => sp.slug === missingSlug);
          if (!sampleProd) {
            continue;
          }
          await client.query(
            `INSERT INTO portal_products (
               name, slug, category_slug, sub_category, brand_name, images_json,
               short_description, description, specs_json, price, mrp, featured, status, stock_qty
             ) VALUES (
               $1, $2, $3, $4, $5, $6::jsonb,
               $7, $8, $9::jsonb, $10, $11, $12, $13, $14
             ) ON CONFLICT (slug) DO NOTHING`,
            [
              sampleProd.name,
              sampleProd.slug,
              sampleProd.categorySlug,
              sampleProd.subCategory ?? '',
              sampleProd.brandName,
              JSON.stringify(sampleProd.images ?? []),
              sampleProd.shortDescription,
              sampleProd.description || sampleProd.shortDescription,
              JSON.stringify(sampleProd.specs ?? []),
              sampleProd.price ?? null,
              sampleProd.mrp ?? null,
              Boolean(sampleProd.featured),
              sampleProd.status,
              typeof sampleProd.stockQty === 'number' ? sampleProd.stockQty : 15,
            ],
          );
        }
        productsRes = await client.query<LockedProductRow>(
          `SELECT id, name, slug, category_slug, images_json, price, status, stock_qty
           FROM portal_products
           WHERE slug = ANY($1::text[])
           ORDER BY id ASC
           FOR UPDATE`,
          [slugs],
        );
        bySlug = new Map(productsRes.rows.map((row) => [row.slug, row]));
      }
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

        // Only reserve stock immediately for verified Showroom Pickup bookings.
        // Razorpay orders deduct stock atomically when payment is verified/captured.
        if (input.paymentMethod === 'showroom_pickup') {
          const nextStock = currentStock - quantity;
          const nextStatus = nextStock <= 0 ? 'sold_out' : 'available';
          if (nextStatus === 'sold_out') {
            soldOutTriggered = true;
          }

          await client.query(
            'UPDATE portal_products SET stock_qty = $1, status = $2, updated_at = NOW() WHERE id = $3',
            [nextStock, nextStatus, product.id],
          );
        }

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

      const shippingInr = calculateShippingInr(effectiveDeliveryMethod, input.city, input.pincode);
      const totalInr = subtotalInr + shippingInr;
      const amountPaise = Math.round(totalInr * 100);

      let razorpayOrderId = '';
      if (input.paymentMethod === 'razorpay') {
        if (amountPaise < 100) {
          throw new OrderRouteError('Minimum online payment order total is Rs 1.', 400);
        }

        const razorpay = new Razorpay({
          key_id: razorpayCfg.keyId,
          key_secret: razorpayCfg.keySecret,
        });

        try {
          const rzpOrder = await razorpay.orders.create({
            amount: amountPaise,
            currency: 'INR',
            receipt: orderNumber,
            notes: {
              customer_name: input.customerName.slice(0, 60),
              customer_phone: input.customerPhone.slice(0, 20),
              delivery_method: effectiveDeliveryMethod,
            },
          });
          razorpayOrderId = rzpOrder.id;
        } catch (err) {
          const maybeErr = err as { statusCode?: number; error?: { description?: string } };
          const status = maybeErr.statusCode === 401 ? 401 : 500;
          const message =
            status === 401
              ? content.checkoutPage.paymentRazorpayUnavailable
              : maybeErr.error?.description ||
                'Unable to initiate Razorpay checkout order. Please try again.';
          throw new OrderRouteError(message, status);
        }
      }

      const initialPaymentStatus = 'pending';
      const initialOrderStatus =
        input.paymentMethod === 'showroom_pickup' ? 'confirmed' : 'pending';
      const stockDeductedOnCreate = input.paymentMethod === 'showroom_pickup';

      const orderRes = await client.query<{ id: number }>(
        `INSERT INTO portal_orders (
           order_number, order_token, customer_id, customer_name, customer_phone, customer_email,
           address_line, city, state, pincode, notes,
           delivery_method, payment_method, payment_status, order_status,
           subtotal_inr, shipping_inr, total_inr, stock_deducted, razorpay_order_id
         ) VALUES (
           $1, $2, $3, $4, $5, $6,
           $7, $8, $9, $10, $11,
           $12, $13, $14, $15,
           $16, $17, $18, $19, $20
         ) RETURNING id`,
        [
          orderNumber,
          orderToken,
          customer.id,
          input.customerName,
          input.customerPhone,
          verifiedEmail,
          isShowroomPickup ? '' : input.addressLine,
          isShowroomPickup ? 'Kozhikode' : input.city,
          input.state || 'Kerala',
          isShowroomPickup ? '' : input.pincode,
          input.notes,
          effectiveDeliveryMethod,
          input.paymentMethod,
          initialPaymentStatus,
          initialOrderStatus,
          subtotalInr,
          shippingInr,
          totalInr,
          stockDeductedOnCreate,
          razorpayOrderId,
        ],
      );

      await client.query(
        `UPDATE portal_customers
         SET name = $1,
             phone = $2,
             phone_digits = CASE WHEN $3 <> '' THEN $3 ELSE phone_digits END,
             email = CASE WHEN email = '' AND $4 <> '' THEN $4 ELSE email END,
             default_address_line = CASE WHEN $5 <> '' THEN $5 ELSE default_address_line END,
             default_city = CASE WHEN $6 <> '' THEN $6 ELSE default_city END,
             default_state = CASE WHEN $7 <> '' THEN $7 ELSE default_state END,
             default_pincode = CASE WHEN $8 <> '' THEN $8 ELSE default_pincode END,
             default_address_meta_json = CASE WHEN $9::text <> '{}' THEN $9::jsonb ELSE default_address_meta_json END,
             updated_at = NOW()
         WHERE id = $10`,
        [
          input.customerName,
          input.customerPhone,
          digitsOnly.slice(-10),
          verifiedEmail,
          !isShowroomPickup && input.saveAddress ? input.addressLine : '',
          !isShowroomPickup && input.saveAddress ? input.city : '',
          !isShowroomPickup && input.saveAddress ? input.state || 'Kerala' : '',
          !isShowroomPickup && input.saveAddress ? input.pincode : '',
          !isShowroomPickup && input.saveAddress && input.addressMeta
            ? JSON.stringify(input.addressMeta)
            : '{}',
          customer.id,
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
        amountPaise,
        razorpayOrderId,
        soldOutTriggered,
        lineItems,
      };
    });

    if (created.soldOutTriggered) {
      revalidateStorefrontPaths(['/', '/products']);
    }

    await recordCustomerActivity({
      customerId: customer.id,
      eventType: 'order_placed',
      productSlug: created.lineItems[0]?.slug ?? '',
      meta: {
        orderNumber,
        totalInr: created.totalInr,
        paymentMethod: input.paymentMethod,
        deliveryMethod: effectiveDeliveryMethod,
        itemCount: created.lineItems.length,
      },
      request,
    });
    invalidateAdminCache();

    const deliveryLabel =
      effectiveDeliveryMethod === 'showroom_pickup'
        ? content.checkoutPage.deliveryPickupTitle
        : effectiveDeliveryMethod === 'kozhikode_local'
          ? content.checkoutPage.deliveryKozhikodeTitle
          : content.checkoutPage.deliveryCourierTitle;

    const paymentLabel =
      input.paymentMethod === 'razorpay'
        ? content.checkoutPage.paymentRazorpayTitle
        : content.checkoutPage.paymentShowroomTitle;

    const destinationText = isShowroomPickup
      ? content.contact.addressLine1
      : [input.addressLine, input.city, input.state, input.pincode].filter(Boolean).join(', ');

    const siteOrigin = (process.env.NEXT_PUBLIC_SITE_URL || content.brand.domain).replace(
      /\/+$/,
      '',
    );
    const receiptUrl = `${siteOrigin}/orders/${encodeURIComponent(orderNumber)}?token=${encodeURIComponent(orderToken)}`;

    let emailReceiptSent = false;
    let emailError = '';
    if (input.paymentMethod === 'showroom_pickup') {
      const emailResult = await sendOrderEmailNotification({
        orderNumber,
        receiptUrl,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: verifiedEmail,
        paymentLabel,
        deliveryLabel,
        destinationText,
        isShowroomPickup,
        subtotalInr: created.subtotalInr,
        shippingInr: created.shippingInr,
        totalInr: created.totalInr,
        items: created.lineItems.map((i) => ({
          productName: i.name,
          quantity: i.quantity,
          unitPriceInr: i.unitPriceInr,
          lineTotalInr: i.lineTotalInr,
        })),
      });
      emailReceiptSent = emailResult.customerSent;
      emailError = emailResult.customerError ?? '';
    }

    return NextResponse.json(
      {
        orderNumber,
        orderToken,
        order_id: created.razorpayOrderId || null,
        amount: created.amountPaise,
        currency: 'INR',
        razorpayOrderId: created.razorpayOrderId || null,
        razorpayKeyId: input.paymentMethod === 'razorpay' ? razorpayCfg.keyId : null,
        subtotalInr: created.subtotalInr,
        shippingInr: created.shippingInr,
        totalInr: created.totalInr,
        deliveryMethod: effectiveDeliveryMethod,
        paymentMethod: input.paymentMethod,
        emailReceiptSent,
        emailError,
      },
      { status: 201 },
    );
  } catch (error) {
    const status = error instanceof OrderRouteError ? error.statusCode : 400;
    const msg = error instanceof Error ? error.message : 'Unable to process order right now.';
    return NextResponse.json({ error: msg }, { status });
  }
}
