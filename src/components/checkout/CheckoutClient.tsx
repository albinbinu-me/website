'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  LogOut,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
} from 'lucide-react';
import { useCustomerAuth } from '@/components/auth/CustomerAuthProvider';
import { useCart } from '@/components/products/CartProvider';
import { content } from '@/content/site';
import {
  calculateShippingInr,
  isShowroomPickupOrder,
  type DeliveryMethod,
  type PaymentMethod,
} from '@/lib/commerce';
import { formatInrPrice } from '@/lib/whatsapp';

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    description?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: 'payment.failed', handler: (response: RazorpayFailureResponse) => void) => void;
}

interface RazorpayConstructor {
  new (options: {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    prefill: {
      name: string;
      email: string;
      contact: string;
    };
    theme: {
      color: string;
    };
    handler: (response: RazorpaySuccessResponse) => void;
    modal: {
      ondismiss: () => void;
    };
  }): RazorpayInstance;
}

interface RazorpayWindow extends Window {
  Razorpay?: RazorpayConstructor;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    const win = window as RazorpayWindow;
    if (win.Razorpay) {
      resolve(true);
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(win.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutClient() {
  const router = useRouter();
  const { items, subtotalInr, clearCart } = useCart();
  const { customer, loading: authLoading, openAuthModal, logout } = useCustomerAuth();

  const [customerName, setCustomerName] = useState<string | null>(null);
  const [customerPhone, setCustomerPhone] = useState<string | null>(null);
  const [customerEmail, setCustomerEmail] = useState('');
  const [addressLine, setAddressLine] = useState<string | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const [stateName, setStateName] = useState<string | null>(null);
  const [pincode, setPincode] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('showroom_pickup');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('showroom_pickup');
  const [razorpayEnabled, setRazorpayEnabled] = useState(false);
  const [razorpayKeyId, setRazorpayKeyId] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const effectiveName = customerName ?? customer?.name ?? '';
  const effectivePhone = customerPhone ?? customer?.phone ?? '';
  const effectiveEmail = customer ? customer.email : customerEmail;
  const effectiveAddress = addressLine ?? customer?.defaultAddressLine ?? '';
  const effectiveCity = city ?? customer?.defaultCity ?? 'Kozhikode';
  const effectiveState = stateName ?? customer?.defaultState ?? 'Kerala';
  const effectivePincode = pincode ?? customer?.defaultPincode ?? '';

  useEffect(() => {
    let active = true;
    fetch('/api/payments/razorpay/config')
      .then(async (res) => {
        if (!active || !res.ok) {
          return;
        }
        const json = (await res.json()) as {
          enabled?: boolean;
          keyId?: string;
        };
        if (active && json.enabled && json.keyId) {
          setRazorpayEnabled(true);
          setRazorpayKeyId(json.keyId);
          setPaymentMethod('razorpay');
        }
      })
      .catch(() => {
        // Fallback cleanly to Showroom Pickup if Razorpay config is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const isShowroomPickup = isShowroomPickupOrder(deliveryMethod, paymentMethod);
  const shippingInr = calculateShippingInr(deliveryMethod, effectiveCity, effectivePincode);
  const totalInr = subtotalInr + shippingInr;
  const requiresAddress = !isShowroomPickup;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-[#e8e8ed] bg-[#fbfbfd] px-6 py-16 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#faf6ee] text-[#9a7b16]">
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-xl font-semibold text-[#1d1d1f]">
          {content.checkoutPage.emptyTitle}
        </h2>
        <p className="mt-2 text-sm text-[#6e6e73]">{content.checkoutPage.emptyDescription}</p>
        <Link
          href="/products"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-[#1d1d1f] px-6 text-xs font-semibold text-white hover:bg-[#333336]"
        >
          {content.cartDrawer.browseCta}
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!customer) {
      setErrorMessage(content.checkoutPage.authRequiredError);
      openAuthModal('login');
      return;
    }

    if (effectiveName.trim().length < 2) {
      setErrorMessage(content.checkoutPage.validationNameRequired);
      return;
    }
    if (effectivePhone.replace(/\D/g, '').length < 10) {
      setErrorMessage(content.checkoutPage.validationPhoneInvalid);
      return;
    }
    if (isShowroomPickup && (!effectiveEmail.trim() || !effectiveEmail.includes('@'))) {
      setErrorMessage(content.checkoutPage.validationEmailRequiredForPickup);
      return;
    }
    if (
      requiresAddress &&
      (!effectiveAddress.trim() || !effectiveCity.trim() || !effectivePincode.trim())
    ) {
      setErrorMessage(content.checkoutPage.validationAddressRequired);
      return;
    }

    setSubmitting(true);
    try {
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: effectiveName,
          customerPhone: effectivePhone,
          customerEmail: effectiveEmail,
          addressLine: effectiveAddress,
          city: effectiveCity,
          state: effectiveState,
          pincode: effectivePincode,
          notes,
          deliveryMethod,
          paymentMethod,
          items: items.map((item) => ({ slug: item.slug, quantity: item.quantity })),
        }),
      });

      const orderJson = (await orderRes.json()) as {
        error?: string;
        orderNumber?: string;
        orderToken?: string;
        amount?: number;
        totalInr?: number;
        razorpayOrderId?: string | null;
        razorpayKeyId?: string | null;
        emailReceiptSent?: boolean;
      };

      if (!orderRes.ok || !orderJson.orderNumber || !orderJson.orderToken) {
        setErrorMessage(orderJson.error ?? content.adminPortal.common.genericError);
        setSubmitting(false);
        return;
      }

      const orderNumber = orderJson.orderNumber;
      const orderToken = orderJson.orderToken;
      const baseReceiptUrl = `/orders/${encodeURIComponent(orderNumber)}?token=${encodeURIComponent(orderToken)}`;

      if (paymentMethod === 'showroom_pickup') {
        clearCart();
        router.push(`${baseReceiptUrl}&emailSent=${orderJson.emailReceiptSent ? '1' : '0'}`);
        return;
      }

      const checkoutKeyId = orderJson.razorpayKeyId || razorpayKeyId;
      if (!orderJson.razorpayOrderId || !checkoutKeyId) {
        setErrorMessage(content.checkoutPage.paymentRazorpayUnavailable);
        setSubmitting(false);
        return;
      }

      const scriptLoaded = await loadRazorpayScript();
      const win = window as RazorpayWindow;
      if (!scriptLoaded || !win.Razorpay) {
        setErrorMessage(content.checkoutPage.paymentScriptLoadFailed);
        setSubmitting(false);
        return;
      }

      let settled = false;
      const rzp = new win.Razorpay({
        key: checkoutKeyId,
        amount: orderJson.amount ?? Math.round((orderJson.totalInr ?? totalInr) * 100),
        currency: 'INR',
        name: content.brand.name,
        description: orderNumber,
        order_id: orderJson.razorpayOrderId,
        prefill: {
          name: effectiveName.trim(),
          email: effectiveEmail.trim(),
          contact: effectivePhone.trim(),
        },
        theme: {
          color: '#1d1d1f',
        },
        handler: async (response) => {
          settled = true;
          try {
            const verifyRes = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderNumber,
                orderToken,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            const verifyJson = (await verifyRes.json().catch(() => ({}))) as {
              ok?: boolean;
              emailSent?: boolean;
              error?: string;
            };
            if (!verifyRes.ok || !verifyJson.ok) {
              setErrorMessage(verifyJson.error || content.checkoutPage.paymentVerificationFailed);
              setSubmitting(false);
              return;
            }
            clearCart();
            router.push(`${baseReceiptUrl}&emailSent=${verifyJson.emailSent ? '1' : '0'}`);
          } catch {
            setErrorMessage(content.checkoutPage.paymentVerificationFailed);
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            if (!settled) {
              setErrorMessage(content.checkoutPage.paymentCancelled);
              setSubmitting(false);
            }
          },
        },
      });

      rzp.on('payment.failed', (failed) => {
        settled = true;
        setErrorMessage(failed?.error?.description || content.checkoutPage.paymentFailedFallback);
        setSubmitting(false);
      });

      rzp.open();
    } catch {
      setErrorMessage(content.adminPortal.common.genericError);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        {authLoading ? (
          <div className="h-20 animate-pulse rounded-2xl border border-[#eceae4] bg-white" />
        ) : customer ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-[#15803d]">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#15803d]">
                    {content.checkoutPage.authVerifiedLabel}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#1d1d1f]">{customer.name}</p>
                  <p className="text-xs text-[#52525b]">{customer.email}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d6d3cb] bg-white px-3.5 text-xs font-semibold text-[#1d1d1f] transition-colors hover:bg-[#faf9f6]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{content.checkoutPage.authSwitchAccountLabel}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#e2c25d]/70 bg-[#faf8f2] p-5 shadow-xs sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f5c518]/20 text-[#9a7b16]">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-[#1d1d1f]">
                    {content.checkoutPage.authBannerHeading}
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#52525b]">
                    {content.checkoutPage.authBannerSubtext}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-[#18181b] px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#27272a]"
              >
                {content.checkoutPage.authOpenCta}
              </button>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-xs">
          <h2 className="text-lg font-semibold text-[#1d1d1f]">
            {content.checkoutPage.customerHeading}
          </h2>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="checkout-name"
                className="block text-xs font-semibold uppercase tracking-wider text-[#6e6e73]"
              >
                {content.checkoutPage.nameLabel}
              </label>
              <input
                id="checkout-name"
                type="text"
                required
                value={effectiveName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={content.checkoutPage.namePlaceholder}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="checkout-phone"
                className="block text-xs font-semibold uppercase tracking-wider text-[#6e6e73]"
              >
                {content.checkoutPage.phoneLabel}
              </label>
              <input
                id="checkout-phone"
                type="tel"
                required
                value={effectivePhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder={content.checkoutPage.phonePlaceholder}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="checkout-email"
                className="block text-xs font-semibold uppercase tracking-wider text-[#6e6e73]"
              >
                {isShowroomPickup
                  ? content.checkoutPage.emailRequiredLabel
                  : content.checkoutPage.emailLabel}
              </label>
              <input
                id="checkout-email"
                type="email"
                required={isShowroomPickup}
                readOnly={Boolean(customer)}
                value={effectiveEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder={content.checkoutPage.emailPlaceholder}
                className={`mt-1.5 h-11 w-full rounded-xl border border-[#d2d2d7] px-3.5 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:outline-none ${
                  customer ? 'bg-[#f4f4f6] text-[#52525b]' : 'bg-[#fbfbfd] focus:bg-white'
                }`}
              />
              {isShowroomPickup ? (
                <p className="mt-1 text-[11px] font-medium text-[#15803d]">
                  {content.checkoutPage.emailPickupHint}
                </p>
              ) : null}
            </div>

            {requiresAddress ? (
              <>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#6e6e73]"
                  >
                    {content.checkoutPage.addressLabel}
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    required
                    value={effectiveAddress}
                    onChange={(e) => setAddressLine(e.target.value)}
                    placeholder={content.checkoutPage.addressPlaceholder}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-city"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#6e6e73]"
                  >
                    {content.checkoutPage.cityLabel}
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    required
                    value={effectiveCity}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={content.checkoutPage.cityPlaceholder}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="checkout-state"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#6e6e73]"
                    >
                      {content.checkoutPage.stateLabel}
                    </label>
                    <input
                      id="checkout-state"
                      type="text"
                      value={effectiveState}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder={content.checkoutPage.statePlaceholder}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-pincode"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#6e6e73]"
                    >
                      {content.checkoutPage.pincodeLabel}
                    </label>
                    <input
                      id="checkout-pincode"
                      type="text"
                      required
                      value={effectivePincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder={content.checkoutPage.pincodePlaceholder}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </>
            ) : null}

            <div className="sm:col-span-2">
              <label
                htmlFor="checkout-notes"
                className="block text-xs font-semibold uppercase tracking-wider text-[#6e6e73]"
              >
                {content.checkoutPage.notesLabel}
              </label>
              <input
                id="checkout-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={content.checkoutPage.notesPlaceholder}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Delivery Method */}
        <div className="rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-xs">
          <h2 className="text-lg font-semibold text-[#1d1d1f]">
            {content.checkoutPage.deliveryHeading}
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3">
            {[
              {
                id: 'showroom_pickup' as const,
                title: content.checkoutPage.deliveryPickupTitle,
                desc: content.checkoutPage.deliveryPickupDesc,
                icon: MapPin,
              },
              {
                id: 'kozhikode_local' as const,
                title: content.checkoutPage.deliveryKozhikodeTitle,
                desc: content.checkoutPage.deliveryKozhikodeDesc,
                icon: Truck,
              },
              {
                id: 'india_courier' as const,
                title: content.checkoutPage.deliveryCourierTitle,
                desc: content.checkoutPage.deliveryCourierDesc,
                icon: Truck,
              },
            ].map((option) => {
              const Icon = option.icon;
              const selected = deliveryMethod === option.id;
              return (
                <label
                  key={option.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                    selected
                      ? 'border-[#1d1d1f] bg-[#faf9f6]'
                      : 'border-[#e5e7eb] bg-white hover:bg-[#fbfbfd]'
                  }`}
                >
                  <input
                    type="radio"
                    name="deliveryMethod"
                    checked={selected}
                    onChange={() => {
                      setDeliveryMethod(option.id);
                      if (
                        option.id !== 'showroom_pickup' &&
                        paymentMethod === 'showroom_pickup' &&
                        razorpayEnabled
                      ) {
                        setPaymentMethod('razorpay');
                      }
                    }}
                    className="mt-1 h-4 w-4 accent-[#1d1d1f]"
                  />
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#9a7b16]" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-[#1d1d1f]">{option.title}</p>
                    <p className="mt-0.5 text-xs text-[#6e6e73]">{option.desc}</p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Payment Method */}
        <div className="rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-xs">
          <h2 className="text-lg font-semibold text-[#1d1d1f]">
            {content.checkoutPage.paymentHeading}
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3">
            <label
              className={`flex items-start gap-3 rounded-xl border p-4 transition-colors ${
                razorpayEnabled ? 'cursor-pointer' : 'cursor-not-allowed opacity-65'
              } ${
                paymentMethod === 'razorpay'
                  ? 'border-[#1d1d1f] bg-[#faf9f6]'
                  : 'border-[#e5e7eb] bg-white'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                disabled={!razorpayEnabled}
                checked={paymentMethod === 'razorpay'}
                onChange={() => setPaymentMethod('razorpay')}
                className="mt-1 h-4 w-4 accent-[#1d1d1f]"
              />
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#1d1d1f]">
                  {content.checkoutPage.paymentRazorpayTitle}
                </p>
                <p className="mt-0.5 text-xs text-[#6e6e73]">
                  {razorpayEnabled
                    ? content.checkoutPage.paymentRazorpayDesc
                    : content.checkoutPage.paymentRazorpayUnavailable}
                </p>
              </div>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                paymentMethod === 'showroom_pickup'
                  ? 'border-[#1d1d1f] bg-[#faf9f6]'
                  : 'border-[#e5e7eb] bg-white hover:bg-[#fbfbfd]'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === 'showroom_pickup'}
                onChange={() => {
                  setPaymentMethod('showroom_pickup');
                  setDeliveryMethod('showroom_pickup');
                }}
                className="mt-1 h-4 w-4 accent-[#1d1d1f]"
              />
              <Store className="mt-0.5 h-4 w-4 shrink-0 text-[#9a7b16]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#1d1d1f]">
                  {content.checkoutPage.paymentShowroomTitle}
                </p>
                <p className="mt-0.5 text-xs text-[#6e6e73]">
                  {content.checkoutPage.paymentShowroomDesc}
                </p>
              </div>
            </label>
          </div>
        </div>
      </div>

      {/* Summary Column */}
      <aside className="lg:col-span-5">
        <div className="sticky top-28 rounded-2xl border border-[#e5e7eb] bg-[#fbfbfd] p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#e8e8ed] pb-3">
            <h2 className="text-base font-semibold text-[#1d1d1f]">
              {content.checkoutPage.summaryHeading}
            </h2>
            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6e6e73] hover:text-[#1d1d1f]"
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              <span>{content.checkoutPage.backToCartLabel}</span>
            </Link>
          </div>

          <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
            {items.map((item) => {
              const qtyLabel = `${item.quantity} × ${formatInrPrice(item.price)}`;
              return (
                <li key={item.slug} className="flex items-center gap-3">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#e5e7eb] bg-white">
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#1d1d1f]">{item.name}</p>
                    <p className="text-[11px] text-[#6e6e73]">{qtyLabel}</p>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-[#1d1d1f]">
                    {formatInrPrice(item.price * item.quantity)}
                  </span>
                </li>
              );
            })}
          </ul>

          <dl className="mt-5 space-y-2 border-t border-[#e8e8ed] pt-4 text-sm">
            <div className="flex items-center justify-between text-[#6e6e73]">
              <dt>{content.checkoutPage.subtotalLabel}</dt>
              <dd className="font-medium text-[#1d1d1f]">{formatInrPrice(subtotalInr)}</dd>
            </div>
            <div className="flex items-center justify-between text-[#6e6e73]">
              <dt>{content.checkoutPage.shippingLabel}</dt>
              <dd className="font-medium text-[#15803d]">
                {shippingInr === 0
                  ? content.checkoutPage.freeShippingLabel
                  : formatInrPrice(shippingInr)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-[#e8e8ed] pt-3 text-base font-bold text-[#1d1d1f]">
              <dt>{content.checkoutPage.totalLabel}</dt>
              <dd>{formatInrPrice(totalInr)}</dd>
            </div>
          </dl>

          {errorMessage ? (
            <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {errorMessage}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting || authLoading}
            onClick={(e) => {
              if (!customer && !authLoading) {
                e.preventDefault();
                openAuthModal('login');
              }
            }}
            className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#f5c518] px-6 text-sm font-bold text-[#1d1d1f] shadow-xs transition-colors hover:bg-[#e5b510] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting
              ? content.checkoutPage.placingOrderLabel
              : !customer && !authLoading
                ? content.checkoutPage.authOpenCta
                : paymentMethod === 'razorpay'
                  ? content.checkoutPage.placeOrderRazorpayCta
                  : content.checkoutPage.placeOrderShowroomCta}
          </button>
          {!customer && !authLoading ? (
            <p className="mt-2.5 text-center text-[11px] font-medium text-[#8a6d14]">
              {content.checkoutPage.authRequiredError}
            </p>
          ) : null}
        </div>
      </aside>
    </form>
  );
}
