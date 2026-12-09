'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, LogOut, Package, ReceiptText, ShoppingBag, XCircle } from 'lucide-react';
import { AuthExperience } from '@/components/auth/AuthExperience';
import { useCustomerAuth } from '@/components/auth/CustomerAuthProvider';
import { content } from '@/content/site';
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
  const { customer, loading: authLoading, logout } = useCustomerAuth();
  const [orders, setOrders] = useState<AccountOrderDto[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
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
    if (!customer) {
      return;
    }
    let active = true;
    fetch('/api/account/orders', { cache: 'no-store' })
      .then(async (res) => {
        if (!active || !res.ok) {
          return;
        }
        const json = (await res.json()) as { orders?: AccountOrderDto[] };
        if (active) {
          setOrders(Array.isArray(json.orders) ? json.orders : []);
        }
      })
      .catch(() => {
        // Keep current orders empty gracefully
      });
    return () => {
      active = false;
    };
  }, [customer]);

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
      await loadOrders();
    } catch {
      setActionError(content.adminPortal.common.genericError);
    } finally {
      setCancellingOrder(null);
    }
  }

  if (authLoading) {
    return <div className="h-72 animate-pulse rounded-3xl border border-[#eae5d9] bg-white" />;
  }

  if (!customer) {
    return <AuthExperience variant="page" onSuccess={() => void loadOrders()} />;
  }

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-[#343d32]/25 bg-[#f1ecdf] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#343d32] text-white">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#343d32]">
                {content.checkoutPage.authVerifiedLabel}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#1e1b16]">{customer.name}</p>
              <p className="text-xs text-[#6b655b]">{customer.phone || customer.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setOrders([]);
              void logout();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#eae5d9] bg-white px-4 text-xs font-semibold text-[#1e1b16] transition-colors hover:bg-[#efe9db]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{content.accountPage.signOutCta}</span>
          </button>
        </div>
      </div>

      {actionError ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {actionError}
        </p>
      ) : null}

      <section className="rounded-2xl border border-[#eae5d9] bg-white p-6">
        <div className="flex items-center justify-between border-b border-[#eae5d9] pb-4">
          <div className="flex items-center gap-2.5">
            <Package className="h-5 w-5 text-[#a44a1d]" aria-hidden="true" />
            <h2 className="font-serif text-xl font-semibold text-[#1e1b16]">
              {content.accountPage.ordersHeading}
            </h2>
          </div>
          <Link
            href="/products"
            className="text-xs font-semibold text-[#a44a1d] hover:text-[#1e1b16] hover:underline"
          >
            {content.accountPage.browseCta}
          </Link>
        </div>

        {ordersLoading ? (
          <div className="mt-6 space-y-3">
            <div className="h-24 animate-pulse rounded-xl bg-[#f7f4ec]" />
            <div className="h-24 animate-pulse rounded-xl bg-[#f7f4ec]" />
          </div>
        ) : orders.length === 0 ? (
          <div className="py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#efe9db] text-[#a44a1d]">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-3 font-serif text-lg font-semibold text-[#1e1b16]">
              {content.accountPage.emptyOrdersTitle}
            </h3>
            <p className="mt-1 text-xs text-[#6b655b]">{content.accountPage.emptyOrdersDesc}</p>
            <Link
              href="/products"
              className="mt-5 inline-flex h-10 items-center rounded-full bg-[#a44a1d] px-6 text-xs font-semibold text-white hover:bg-[#8d3e17]"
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
                  className="rounded-xl border border-[#eae5d9] bg-[#f7f4ec] p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eae5d9] pb-3">
                    <div>
                      <p className="text-sm font-bold text-[#1e1b16]">{order.orderNumber}</p>
                      <p className="text-xs text-[#6b655b]">{formattedDate}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#eae5d9] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1e1b16]">
                        {statusLabel}
                      </span>
                      <span className="rounded-full bg-[#efe9db] px-2.5 py-1 text-[11px] font-semibold text-[#a44a1d]">
                        {paymentLabel}
                      </span>
                      <span className="text-sm font-bold tabular-nums text-[#1e1b16]">
                        {formatInrPrice(order.totalInr)}
                      </span>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1.5 text-xs text-[#6b655b]">
                    {order.items.map((item) => {
                      const lineText = `${item.productName} × ${item.quantity}`;
                      return (
                        <li key={item.productSlug} className="flex items-center justify-between">
                          <span>{lineText}</span>
                          <span className="font-semibold text-[#1e1b16]">
                            {formatInrPrice(item.lineTotalInr)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <Link
                      href={receiptHref}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1e1b16] px-4 text-xs font-semibold text-white hover:bg-[#a44a1d]"
                    >
                      <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{content.accountPage.viewReceiptCta}</span>
                    </Link>

                    {canCancel ? (
                      <button
                        type="button"
                        disabled={isCancelling}
                        onClick={() => handleCancelOrder(order.orderNumber)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-200 bg-white px-4 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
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
    </div>
  );
}
