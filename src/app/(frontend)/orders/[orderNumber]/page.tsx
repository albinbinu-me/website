import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2, MailCheck, MailWarning, MessageCircle } from 'lucide-react';
import { PrintReceiptButton } from '@/components/orders/PrintReceiptButton';
import { ResendReceiptEmailButton } from '@/components/orders/ResendReceiptEmailButton';
import { content } from '@/content/site';
import { dbQuery } from '@/lib/db';
import { timingSafeEqualHex } from '@/lib/orders';
import { buildWhatsAppUrl, formatInrPrice } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: content.orderConfirmationPage.eyebrow,
};

interface OrderPageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ token?: string; emailSent?: string; emailError?: string }>;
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
  const { token = '', emailSent = '', emailError = '' } = await searchParams;

  let matchedOrder: MatchedOrderRow | null = null;
  let orderItems: OrderItemRow[] = [];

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
      }
    } catch {
      matchedOrder = null;
    }
  }

  if (!matchedOrder) {
    return (
      <div className="bg-[#f7f4ec] py-16">
        <div className="mx-auto max-w-xl rounded-3xl border border-[#eae5d9] bg-white px-6 py-14 text-center">
          <h1 className="font-serif text-2xl font-semibold text-[#1e1b16]">
            {content.orderConfirmationPage.notFoundTitle}
          </h1>
          <p className="mt-2 text-sm text-[#6b655b]">
            {content.orderConfirmationPage.notFoundDescription}
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex h-11 items-center rounded-full bg-[#1e1b16] px-6 text-xs font-semibold text-white hover:bg-[#a44a1d]"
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
    matchedOrder.payment_method === 'razorpay'
      ? content.checkoutPage.paymentRazorpayTitle
      : content.checkoutPage.paymentShowroomTitle;

  const destinationText = isShowroomPickup
    ? content.contact.addressLine1
    : [matchedOrder.address_line, matchedOrder.city, matchedOrder.state, matchedOrder.pincode]
        .filter(Boolean)
        .join(', ');

  const emailNoticeText =
    emailSent === '1' && matchedOrder.customer_email
      ? `${content.orderConfirmationPage.emailReceiptSentPrefix} ${matchedOrder.customer_email}`
      : null;

  const emailWarningText =
    emailSent === '0' && matchedOrder.customer_email
      ? emailError === 'sandbox_domain'
        ? `Order confirmed! Note: Email receipt to ${matchedOrder.customer_email} was skipped because the store sender uses Resend's test domain (onboarding@resend.dev). Save or print this receipt below.`
        : `Order confirmed! We could not deliver the receipt email to ${matchedOrder.customer_email} right now — please save or print your receipt below.`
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

  return (
    <div className="bg-[#f7f4ec] py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#eae5d9] bg-white p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#343d32]/10 px-3.5 py-1 text-xs font-semibold text-[#343d32]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{statusBadge}</span>
            </span>
            <span className="text-xs font-semibold text-[#6b655b]">
              {matchedOrder.order_number}
            </span>
          </div>

          <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-[#1e1b16]">
            {greetingHeading}
          </h1>
          <p className="mt-1.5 text-sm text-[#6b655b]">{content.orderConfirmationPage.subtitle}</p>

          {emailNoticeText ? (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-[#343d32]/20 bg-[#f1ecdf] px-4 py-3 text-xs font-medium text-[#343d32]">
              <MailCheck className="h-4 w-4 shrink-0 text-[#a44a1d]" aria-hidden="true" />
              <span>{emailNoticeText}</span>
            </div>
          ) : null}

          {emailWarningText ? (
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#a44a1d]/30 bg-[#faf5ec] px-4 py-3 text-xs font-medium text-[#8d3e17]">
              <MailWarning className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{emailWarningText}</span>
            </div>
          ) : null}

          <dl className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#eae5d9] bg-[#f7f4ec] p-5 text-xs sm:grid-cols-2">
            <div>
              <dt className="font-semibold uppercase tracking-wider text-[#6b655b]">
                {content.orderConfirmationPage.orderNumberLabel}
              </dt>
              <dd className="mt-1 font-bold text-[#1e1b16]">{matchedOrder.order_number}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-[#6b655b]">
                {content.orderConfirmationPage.paymentMethodLabel}
              </dt>
              <dd className="mt-1 font-semibold text-[#1e1b16]">{paymentLabel}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-[#6b655b]">
                {content.orderConfirmationPage.deliveryMethodLabel}
              </dt>
              <dd className="mt-1 font-semibold text-[#1e1b16]">{deliveryLabel}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-[#6b655b]">
                {content.orderConfirmationPage.shippingAddressLabel}
              </dt>
              <dd className="mt-1 font-medium text-[#1e1b16]">{destinationText}</dd>
            </div>
          </dl>

          <div className="mt-6">
            <h2 className="font-serif text-lg font-semibold text-[#1e1b16]">
              {content.orderConfirmationPage.itemsHeading}
            </h2>
            <ul className="mt-3 divide-y divide-[#eae5d9] rounded-2xl border border-[#eae5d9] bg-white px-4">
              {orderItems.map((item) => {
                const qtyText = `${item.quantity} × ${formatInrPrice(item.unit_price_inr)}`;
                return (
                  <li key={item.product_slug} className="flex items-center gap-3 py-3">
                    {item.image_url ? (
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#eae5d9] bg-[#f1ecdf]">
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
                      <p className="truncate text-xs font-semibold text-[#1e1b16]">
                        {item.product_name}
                      </p>
                      <p className="text-[11px] text-[#6b655b]">{qtyText}</p>
                    </div>
                    <span className="shrink-0 text-xs font-bold tabular-nums text-[#1e1b16]">
                      {formatInrPrice(item.line_total_inr)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <dl className="mt-5 space-y-2 border-t border-[#eae5d9] pt-4 text-sm">
            <div className="flex justify-between text-[#6b655b]">
              <dt>{content.orderConfirmationPage.subtotalLabel}</dt>
              <dd className="tabular-nums">{formatInrPrice(matchedOrder.subtotal_inr)}</dd>
            </div>
            <div className="flex justify-between text-[#6b655b]">
              <dt>{content.orderConfirmationPage.shippingLabel}</dt>
              <dd className="font-semibold text-[#343d32]">
                {matchedOrder.shipping_inr === 0
                  ? content.checkoutPage.freeShippingLabel
                  : formatInrPrice(matchedOrder.shipping_inr)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[#eae5d9] pt-3 text-base font-bold text-[#1e1b16]">
              <dt>{content.orderConfirmationPage.totalLabel}</dt>
              <dd className="tabular-nums">{formatInrPrice(matchedOrder.total_inr)}</dd>
            </div>
          </dl>

          <ResendReceiptEmailButton
            orderNumber={matchedOrder.order_number}
            orderToken={matchedOrder.order_token}
            initialEmail={matchedOrder.customer_email}
          />

          <div className="mt-6 flex flex-wrap gap-3 print:hidden">
            <PrintReceiptButton />
            <Link
              href="/products"
              className="inline-flex h-11 items-center justify-center rounded-full bg-[#a44a1d] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#8d3e17]"
            >
              {content.orderConfirmationPage.continueShoppingCta}
            </Link>
            <a
              href={whatsappTrackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#1e1b16] bg-white px-6 text-xs font-semibold text-[#1e1b16] transition-colors hover:bg-[#f1ecdf]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{content.orderConfirmationPage.whatsappSupportCta}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
