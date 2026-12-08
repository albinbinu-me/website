'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Package, ReceiptText, ShoppingBag, XCircle } from 'lucide-react';
import { GoogleCustomerAuthCard } from '@/components/auth/GoogleCustomerAuthCard';
import { content } from '@/content/site';
import type { PortalCustomer } from '@/lib/auth';
import type { FirebaseClientConfig } from '@/lib/firebase-client';
import { formatInrPrice } from '@/lib/whatsapp';

interface AccountOrderItemDto {
  productSlug: string;
  productName: string;
  imageUrl: string;
  unitPriceInr: number;
  quantity: number;
  lineTotalInr: number;
}

interface AccountOrderDto {
  orderNumber: string;
  orderToken: string;
  deliveryMethod: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  subtotalInr: number;
  shippingInr: number;
  totalInr: number;
  createdAt: string;
  items: AccountOrderItemDto[];
}

export function AccountClient() {
  const [customer, setCustomer] = useState<PortalCustomer | null>(null);
  const [authEnabled, setAuthEnabled] = useState(false);
  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseClientConfig | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [orders, setOrders] = useState<AccountOrderDto[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const refreshOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const res = await fetch('/api/account/orders', { cache: 'no-store' });
      if (!res.ok) {
        setOrders([]);
        return;
      }
      const json = (await res.json()) as { orders?: AccountOrderDto[] };
      setOrders(Array.isArray(json.orders) ? json.orders : []);
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/customer/me', { cache: 'no-store' })
      .then(async (res) => {
        if (!active || !res.ok) {
          return;
        }
        const json = (await res.json()) as {
          enabled?: boolean;
          firebaseConfig?: FirebaseClientConfig | null;
          customer?: PortalCustomer | null;
        };
        if (!active) {
          return;
        }
        setAuthEnabled(Boolean(json.enabled));
        setFirebaseConfig(json.firebaseConfig ?? null);
        const nextCustomer = json.customer ?? null;
        setCustomer(nextCustomer);

        if (nextCustomer) {
          const ordersRes = await fetch('/api/account/orders', { cache: 'no-store' });
          if (active && ordersRes.ok) {
            const ordersJson = (await ordersRes.json()) as { orders?: AccountOrderDto[] };
            setOrders(Array.isArray(ordersJson.orders) ? ordersJson.orders : []);
          }
        }
      })
      .catch(() => {
        // Fallback cleanly when unavailable
      })
      .finally(() => {
        if (active) {
          setAuthLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  function handleCustomerChange(nextCustomer: PortalCustomer | null) {
    setCustomer(nextCustomer);
    if (nextCustomer) {
      void refreshOrders();
    } else {
      setOrders([]);
    }
  }

  async function handleCancelOrder(orderNumber: string) {
    setActionError(null);
    setCancellingOrder(orderNumber);
    try {
      const res = await fetch(`/api/account/orders/${encodeURIComponent(orderNumber)}/cancel`, {
        method: 'POST',
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setActionError(json.error || content.adminPortal.common.genericError);
        return;
      }
      await refreshOrders();
    } catch {
      setActionError(content.adminPortal.common.genericError);
    } finally {
      setCancellingOrder(null);
    }
  }

  return (
    <div className="space-y-8">
      <GoogleCustomerAuthCard
        customer={customer}
        authEnabled={authEnabled}
        firebaseConfig={firebaseConfig}
        loading={authLoading}
        onCustomerChange={handleCustomerChange}
      />

      {actionError ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {actionError}
        </p>
      ) : null}

      {customer ? (
        <section className="rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#eceae4] pb-4">
            <div className="flex items-center gap-2.5">
              <Package className="h-5 w-5 text-[#9a7b16]" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-[#1d1d1f]">
                {content.accountPage.ordersHeading}
              </h2>
            </div>
            <Link
              href="/products"
              className="text-xs font-semibold text-[#9a7b16] hover:text-[#1d1d1f]"
            >
              {content.accountPage.browseCta}
            </Link>
          </div>

          {ordersLoading ? (
            <div className="mt-6 space-y-3">
              <div className="h-24 animate-pulse rounded-xl bg-[#f7f5f0]" />
              <div className="h-24 animate-pulse rounded-xl bg-[#f7f5f0]" />
            </div>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#faf6ee] text-[#9a7b16]">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-base font-semibold text-[#1d1d1f]">
                {content.accountPage.emptyOrdersTitle}
              </h3>
              <p className="mt-1 text-xs text-[#6e6e73]">{content.accountPage.emptyOrdersDesc}</p>
              <Link
                href="/products"
                className="mt-5 inline-flex h-10 items-center rounded-full bg-[#1d1d1f] px-5 text-xs font-semibold text-white hover:bg-[#333336]"
              >
                {content.accountPage.browseCta}
              </Link>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {orders.map((order) => {
                const statusLabel =
                  content.accountPage.statusLabels[
                    order.orderStatus as keyof typeof content.accountPage.statusLabels
                  ] ?? order.orderStatus;
                const paymentLabel =
                  order.paymentStatus === 'paid'
                    ? content.accountPage.paymentLabels.paid
                    : order.paymentStatus === 'failed'
                      ? content.accountPage.paymentLabels.failed
                      : content.accountPage.paymentLabels.pending;
                const receiptHref = `/orders/${encodeURIComponent(order.orderNumber)}?token=${encodeURIComponent(order.orderToken)}`;
                const canCancel =
                  order.paymentStatus !== 'paid' &&
                  (order.orderStatus === 'pending' || order.orderStatus === 'confirmed');
                const formattedDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                });
                const isCancelling = cancellingOrder === order.orderNumber;

                return (
                  <div
                    key={order.orderNumber}
                    className="rounded-xl border border-[#eceae4] bg-[#fbfbfd] p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eceae4] pb-3">
                      <div>
                        <p className="text-sm font-bold text-[#1d1d1f]">{order.orderNumber}</p>
                        <p className="text-xs text-[#6e6e73]">{formattedDate}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1d1d1f] ring-1 ring-[#e5e7eb]">
                          {statusLabel}
                        </span>
                        <span className="rounded-full bg-[#faf6ee] px-2.5 py-1 text-[11px] font-semibold text-[#9a7b16]">
                          {paymentLabel}
                        </span>
                        <span className="text-sm font-bold text-[#1d1d1f]">
                          {formatInrPrice(order.totalInr)}
                        </span>
                      </div>
                    </div>

                    <ul className="mt-3 space-y-1.5 text-xs text-[#52525b]">
                      {order.items.map((item) => {
                        const lineText = `${item.productName} × ${item.quantity}`;
                        return (
                          <li key={item.productSlug} className="flex items-center justify-between">
                            <span>{lineText}</span>
                            <span className="font-semibold text-[#1d1d1f]">
                              {formatInrPrice(item.lineTotalInr)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <Link
                        href={receiptHref}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1d1d1f] px-3.5 text-xs font-semibold text-white hover:bg-[#333336]"
                      >
                        <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{content.accountPage.viewReceiptCta}</span>
                      </Link>

                      {canCancel ? (
                        <button
                          type="button"
                          disabled={isCancelling}
                          onClick={() => handleCancelOrder(order.orderNumber)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {isCancelling
                              ? content.accountPage.cancellingLabel
                              : content.accountPage.cancelOrderCta}
                          </span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
