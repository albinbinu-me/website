import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2, MailCheck, MessageCircle } from 'lucide-react';
import { ClearCartOnPaid } from '@/components/checkout/ClearCartOnPaid';
import { content } from '@/content/site';
import { fetchCashfreeOrderStatus, getCashfreeConfig } from '@/lib/cashfree';
import { dbQuery } from '@/lib/db';
import {
  markOrderFailedAndRestoreStock,
  markOrderPaidByOrderNumber,
  timingSafeEqualHex,
} from '@/lib/orders';
import { buildWhatsAppUrl, formatInrPrice } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: content.orderConfirmationPage.eyebrow,
};

interface OrderPageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ token?: string; emailSent?: string }>;
}

interface MatchedOrderRow {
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
}

interface OrderItemRow {
  product_slug: string;
  product_name: string;
  image_url: string;
  unit_price_inr: number;
  quantity: number;
  line_total_inr: number;
}

export default async function OrderConfirmationPage({ params, searchParams }: OrderPageProps) {
  const { orderNumber } = await params;
  const { token = '', emailSent = '' } = await searchParams;

  let matchedOrder: MatchedOrderRow | null = null;
  let orderItems: OrderItemRow[] = [];
  let syncedEmailSent = false;

  if (orderNumber && token) {
    try {
      const orderRes = await dbQuery<MatchedOrderRow>(
        `SELECT id, order_number, order_token, customer_name, customer_phone, customer_email,
                address_line, city, state, pincode, delivery_method, payment_method, payment_status,
                order_status, subtotal_inr, shipping_inr, total_inr
         FROM portal_orders
         WHERE order_number = $1
         LIMIT 1`,
        [orderNumber],
      );
      const found = orderRes.rows[0];
      if (found && timingSafeEqualHex(found.order_token, token)) {
        matchedOrder = found;
        const itemsRes = await dbQuery<OrderItemRow>(
          `SELECT product_slug, product_name, image_url, unit_price_inr, quantity, line_total_inr
           FROM portal_order_items
           WHERE order_id = $1
           ORDER BY id ASC`,
          [found.id],
        );
        orderItems = itemsRes.rows;

        if (
          matchedOrder.payment_method === 'cashfree' &&
          matchedOrder.payment_status === 'pending' &&
          getCashfreeConfig().enabled
        ) {
          try {
            const cfStatus = await fetchCashfreeOrderStatus(matchedOrder.order_number);
            if (cfStatus.orderStatus === 'PAID') {
              const paidRes = await markOrderPaidByOrderNumber(
                matchedOrder.order_number,
                cfStatus.cfOrderId,
              );
              matchedOrder = {
                ...matchedOrder,
                payment_status: 'paid',
                order_status:
                  matchedOrder.order_status === 'pending' ? 'confirmed' : matchedOrder.order_status,
              };
              syncedEmailSent = paidRes.customerEmailSent;
            } else if (
              cfStatus.orderStatus === 'CANCELLED' ||
              cfStatus.orderStatus === 'EXPIRED' ||
              cfStatus.orderStatus === 'TERMINATED'
            ) {
              await markOrderFailedAndRestoreStock(matchedOrder.order_number);
              matchedOrder = {
                ...matchedOrder,
                payment_status: 'failed',
                order_status: 'cancelled',
              };
            }
          } catch {
            // Keep stored pending state cleanly if gateway lookup times out
          }
        }
      }
    } catch {
      matchedOrder = null;
    }
  }

  if (!matchedOrder) {
    return (
      <div className="bg-white py-16">
        <div className="mx-auto max-w-xl rounded-3xl border border-[#e8e8ed] bg-[#fbfbfd] px-6 py-14 text-center">
          <h1 className="text-xl font-semibold text-[#1d1d1f]">
            {content.orderConfirmationPage.notFoundTitle}
          </h1>
          <p className="mt-2 text-sm text-[#6e6e73]">
            {content.orderConfirmationPage.notFoundDescription}
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex h-10 items-center rounded-full bg-[#1d1d1f] px-5 text-xs font-semibold text-white"
          >
            {content.orderConfirmationPage.continueShoppingCta}
          </Link>
        </div>
      </div>
    );
  }

  const isShowroomPickup =
    matchedOrder.delivery_method === 'showroom_pickup' ||
    matchedOrder.payment_method === 'showroom_pickup';
  const greetingHeading = `${content.orderConfirmationPage.headingPrefix} ${matchedOrder.customer_name}`;
  const statusBadge =
    matchedOrder.order_status === 'cancelled' || matchedOrder.payment_status === 'failed'
      ? content.orderConfirmationPage.cancelledBadge
      : matchedOrder.payment_status === 'paid'
        ? content.orderConfirmationPage.paidBadge
        : isShowroomPickup
          ? content.orderConfirmationPage.showroomPickupBadge
          : content.orderConfirmationPage.pendingBadge;

  const deliveryLabel =
    matchedOrder.delivery_method === 'showroom_pickup'
      ? content.checkoutPage.deliveryPickupTitle
      : matchedOrder.delivery_method === 'kozhikode_local'
        ? content.checkoutPage.deliveryKozhikodeTitle
        : content.checkoutPage.deliveryCourierTitle;

  const paymentLabel =
    matchedOrder.payment_method === 'cashfree'
      ? content.checkoutPage.paymentCashfreeTitle
      : content.checkoutPage.paymentShowroomTitle;

  const destinationText = isShowroomPickup
    ? content.contact.addressLine1
    : [matchedOrder.address_line, matchedOrder.city, matchedOrder.state, matchedOrder.pincode]
        .filter(Boolean)
        .join(', ');

  const emailNoticeText =
    (emailSent === '1' || syncedEmailSent) && matchedOrder.customer_email
      ? `${content.orderConfirmationPage.emailReceiptSentPrefix} ${matchedOrder.customer_email}`
      : null;

  const whatsappMessageLines = [
    `Hello Mall of Decor! Order *${matchedOrder.order_number}* (${paymentLabel})`,
    `Customer: ${matchedOrder.customer_name} (${matchedOrder.customer_phone})`,
    `Method: ${deliveryLabel} — ${destinationText}`,
    '',
    'Items:',
    ...orderItems.map(
      (i, idx) =>
        `${idx + 1}. ${i.product_name} × ${i.quantity} = ${formatInrPrice(i.line_total_inr)}`,
    ),
    `Total: ${formatInrPrice(matchedOrder.total_inr)}`,
  ];

  const whatsappTrackUrl = buildWhatsAppUrl(whatsappMessageLines.join('\n'));
  const whatsappCtaLabel = content.orderConfirmationPage.whatsappSupportCta;

  return (
    <div className="bg-white py-12 sm:py-16">
      <ClearCartOnPaid active={matchedOrder.payment_status === 'paid'} />
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#e5e7eb] bg-[#fbfbfd] p-6 shadow-xs sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#15803d]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{statusBadge}</span>
            </span>
            <span className="text-xs font-semibold text-[#6e6e73]">
              {matchedOrder.order_number}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#1d1d1f] sm:text-3xl">
            {greetingHeading}
          </h1>
          <p className="mt-1.5 text-sm text-[#6e6e73]">{content.orderConfirmationPage.subtitle}</p>

          {emailNoticeText ? (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-[#15803d]">
              <MailCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{emailNoticeText}</span>
            </div>
          ) : null}

          <dl className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#e8e8ed] bg-white p-5 text-xs sm:grid-cols-2">
            <div>
              <dt className="font-semibold uppercase tracking-wider text-[#6e6e73]">
                {content.orderConfirmationPage.orderNumberLabel}
              </dt>
              <dd className="mt-1 font-bold text-[#1d1d1f]">{matchedOrder.order_number}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-[#6e6e73]">
                {content.orderConfirmationPage.paymentMethodLabel}
              </dt>
              <dd className="mt-1 font-semibold text-[#1d1d1f]">{paymentLabel}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-[#6e6e73]">
                {content.orderConfirmationPage.deliveryMethodLabel}
              </dt>
              <dd className="mt-1 font-semibold text-[#1d1d1f]">{deliveryLabel}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-[#6e6e73]">
                {content.orderConfirmationPage.shippingAddressLabel}
              </dt>
              <dd className="mt-1 font-medium text-[#1d1d1f]">{destinationText}</dd>
            </div>
          </dl>

          <div className="mt-6">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">
              {content.orderConfirmationPage.itemsHeading}
            </h2>
            <ul className="mt-3 divide-y divide-[#eceae4] rounded-2xl border border-[#e8e8ed] bg-white px-4">
              {orderItems.map((item) => {
                const qtyText = `${item.quantity} × ${formatInrPrice(item.unit_price_inr)}`;
                return (
                  <li key={item.product_slug} className="flex items-center gap-3 py-3">
                    {item.image_url ? (
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#e8e8ed]">
                        <Image
                          src={item.image_url}
                          alt={item.product_name}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#1d1d1f]">
                        {item.product_name}
                      </p>
                      <p className="text-[11px] text-[#6e6e73]">{qtyText}</p>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-[#1d1d1f]">
                      {formatInrPrice(item.line_total_inr)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <dl className="mt-5 space-y-2 border-t border-[#e8e8ed] pt-4 text-sm">
            <div className="flex justify-between text-[#6e6e73]">
              <dt>{content.orderConfirmationPage.subtotalLabel}</dt>
              <dd>{formatInrPrice(matchedOrder.subtotal_inr)}</dd>
            </div>
            <div className="flex justify-between text-[#6e6e73]">
              <dt>{content.orderConfirmationPage.shippingLabel}</dt>
              <dd>
                {matchedOrder.shipping_inr === 0
                  ? content.checkoutPage.freeShippingLabel
                  : formatInrPrice(matchedOrder.shipping_inr)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[#e8e8ed] pt-3 text-base font-bold text-[#1d1d1f]">
              <dt>{content.orderConfirmationPage.totalLabel}</dt>
              <dd>{formatInrPrice(matchedOrder.total_inr)}</dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/products"
              className="inline-flex h-11 items-center justify-center rounded-full bg-[#1d1d1f] px-6 text-xs font-semibold text-white hover:bg-[#333336]"
            >
              {content.orderConfirmationPage.continueShoppingCta}
            </Link>
            <a
              href={whatsappTrackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#15803d] px-6 text-xs font-semibold text-white hover:bg-[#166534]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{whatsappCtaLabel}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
