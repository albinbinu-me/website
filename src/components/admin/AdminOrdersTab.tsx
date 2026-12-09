'use client';

import { useState } from 'react';
import { Mail, MapPin, Package, Phone, Truck } from 'lucide-react';
import type { OrderRowDto } from '@/components/admin/admin-types';
import { content } from '@/content/site';
import { formatInrPrice } from '@/lib/whatsapp';

interface AdminOrdersTabProps {
  orders: OrderRowDto[];
  onRefresh: () => Promise<void>;
}

const ORDER_STATUSES: Array<{ value: OrderRowDto['order_status']; label: string }> = [
  { value: 'pending', label: content.adminPortal.orders.statusPending },
  { value: 'confirmed', label: content.adminPortal.orders.statusConfirmed },
  { value: 'packed', label: content.adminPortal.orders.statusPacked },
  { value: 'shipped', label: content.adminPortal.orders.statusShipped },
  { value: 'delivered', label: content.adminPortal.orders.statusDelivered },
  { value: 'cancelled', label: content.adminPortal.orders.statusCancelled },
];

const ADMIN_RESEND_CTA = 'Resend Email';
const ADMIN_SENDING_CTA = 'Sending...';

export function AdminOrdersTab({ orders, onRefresh }: AdminOrdersTabProps) {
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [resendingOrderNumber, setResendingOrderNumber] = useState<string | null>(null);
  const [emailFeedback, setEmailFeedback] = useState<{
    orderNumber: string;
    message: string;
    isError: boolean;
  } | null>(null);

  const visibleOrders =
    filterStatus === 'all' ? orders : orders.filter((o) => o.order_status === filterStatus);

  async function updateOrderStatus(id: number, orderStatus: OrderRowDto['order_status']) {
    setUpdatingId(id);
    try {
      await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, orderStatus }),
      });
      await onRefresh();
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleAdminResendEmail(orderNumber: string) {
    setResendingOrderNumber(orderNumber);
    setEmailFeedback(null);
    try {
      const res = await fetch('/api/admin/orders/resend-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        recipientEmail?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setEmailFeedback({
          orderNumber,
          message: json.error || 'Could not resend receipt email.',
          isError: true,
        });
        return;
      }
      setEmailFeedback({
        orderNumber,
        message: `Receipt emailed to ${json.recipientEmail}`,
        isError: false,
      });
    } finally {
      setResendingOrderNumber(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[#1d1d1f]">
          {content.adminPortal.orders.heading}
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilterStatus('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filterStatus === 'all'
                ? 'bg-[#1d1d1f] text-white'
                : 'border border-[#d2d2d7] bg-white text-[#1d1d1f]'
            }`}
          >
            {content.adminPortal.orders.filterAll}
          </button>
          {ORDER_STATUSES.map((st) => (
            <button
              key={st.value}
              type="button"
              onClick={() => setFilterStatus(st.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filterStatus === st.value
                  ? 'bg-[#1d1d1f] text-white'
                  : 'border border-[#d2d2d7] bg-white text-[#1d1d1f]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {visibleOrders.length === 0 ? (
        <div className="rounded-2xl border border-[#e8e8ed] bg-white p-8 text-center text-sm text-[#6e6e73]">
          {content.adminPortal.orders.empty}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleOrders.map((order) => {
            const paymentBadge =
              order.payment_status === 'paid'
                ? content.adminPortal.orders.paymentPaid
                : order.payment_status === 'failed'
                  ? content.adminPortal.orders.paymentFailed
                  : order.payment_method === 'whatsapp'
                    ? content.adminPortal.orders.paymentWhatsapp
                    : order.payment_method === 'showroom_pickup'
                      ? content.adminPortal.orders.paymentShowroom
                      : content.adminPortal.orders.paymentPending;

            const addressText =
              order.delivery_method === 'showroom_pickup'
                ? content.checkoutPage.deliveryPickupTitle
                : [order.address_line, order.city, order.state, order.pincode]
                    .filter(Boolean)
                    .join(', ');

            const itemsCountLabel = `${order.items.length} ${content.adminPortal.orders.itemsSuffix}`;

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-[#e8e8ed] bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#f0f0f3] pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#1d1d1f]">{order.order_number}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          order.payment_status === 'paid'
                            ? 'bg-emerald-50 text-[#15803d]'
                            : order.payment_status === 'failed'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-[#faf6ee] text-[#9a7b16]'
                        }`}
                      >
                        {paymentBadge}
                      </span>
                      <span className="rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[11px] font-medium text-[#6e6e73]">
                        {itemsCountLabel}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#6e6e73]">
                      <span className="font-semibold text-[#1d1d1f]">{order.customer_name}</span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3" aria-hidden="true" />
                        <span>{order.customer_phone}</span>
                      </span>
                      {order.customer_email ? (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3 w-3" aria-hidden="true" />
                          <span>{order.customer_email}</span>
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-1">
                        {order.delivery_method === 'showroom_pickup' ? (
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Truck className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{addressText}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-base font-bold text-[#1d1d1f]">
                      {formatInrPrice(order.total_inr)}
                    </span>
                    {order.customer_email ? (
                      <button
                        type="button"
                        disabled={resendingOrderNumber === order.order_number}
                        onClick={() => void handleAdminResendEmail(order.order_number)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#d2d2d7] bg-white px-3.5 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-50"
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {resendingOrderNumber === order.order_number
                            ? ADMIN_SENDING_CTA
                            : ADMIN_RESEND_CTA}
                        </span>
                      </button>
                    ) : null}
                    <select
                      aria-label={order.order_number}
                      disabled={updatingId === order.id}
                      value={order.order_status}
                      onChange={(e) =>
                        void updateOrderStatus(
                          order.id,
                          e.target.value as OrderRowDto['order_status'],
                        )
                      }
                      className="h-9 rounded-full border border-[#d2d2d7] bg-[#fbfbfd] px-3 text-xs font-semibold text-[#1d1d1f] focus:border-[#1d1d1f] focus:outline-none"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st.value} value={st.value}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {emailFeedback && emailFeedback.orderNumber === order.order_number ? (
                  <p
                    className={`mt-3 rounded-xl px-3 py-2 text-xs font-medium ${
                      emailFeedback.isError
                        ? 'bg-red-50 text-red-700'
                        : 'bg-emerald-50 text-[#15803d]'
                    }`}
                  >
                    {emailFeedback.message}
                  </p>
                ) : null}

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {order.items.map((item) => {
                    const qtyLine = `${item.quantity} × ${formatInrPrice(item.unit_price_inr)}`;
                    return (
                      <div
                        key={item.product_slug}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[#fbfbfd] px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <Package
                            className="h-3.5 w-3.5 shrink-0 text-[#9a7b16]"
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium text-[#1d1d1f]">
                            {item.product_name}
                          </span>
                        </div>
                        <span className="shrink-0 text-[#6e6e73]">{qtyLine}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
