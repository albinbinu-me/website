'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Compass,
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

type AddressKind = 'Home' | 'Work' | 'Other';

const ADDRESS_KINDS: Array<{ id: AddressKind; label: string }> = [
  { id: 'Home', label: content.checkoutPage.homeLabel },
  { id: 'Work', label: content.checkoutPage.workLabel },
  { id: 'Other', label: content.checkoutPage.otherLabel },
];

const VEHICLE_OPTIONS = [
  'Two-wheeler / standard gate',
  'Light commercial / car road access',
  'Restricted lane — call before arrival',
] as const;

const PREFERRED_TIMES = [
  'Anytime (10 AM – 7 PM)',
  'Morning (10 AM – 1 PM)',
  'Afternoon (1 PM – 5 PM)',
  'Evening (5 PM – 8 PM)',
] as const;

function isKozhikodePinOrCity(cityName: string, pincode: string): boolean {
  const cleanCity = cityName.trim().toLowerCase();
  const cleanPin = pincode.trim();
  return (
    cleanPin.startsWith('673') || cleanCity.includes('kozhikode') || cleanCity.includes('calicut')
  );
}

const STEP_NUM_1 = '1';
const STEP_NUM_2 = '2';
const STEP_NUM_3 = '3';
const STEP_1_HEADER = `1 · ${content.checkoutPage.step1Title}`;
const STEP_2_HEADER = `2 · ${content.checkoutPage.step2Title}`;
const STEP_3_HEADER = `3 · ${content.checkoutPage.step3Title}`;
const KOZHIKODE_PIN_OK_BADGE = '673xxx Kozhikode free delivery eligible';
const LOCATION_DETECTED_NOTE =
  'Coordinates captured — please confirm house/flat no., street & pincode.';
const LOCATION_UNAVAILABLE_NOTE =
  'Location permission declined or unavailable — please enter your address manually.';
const PICKUP_SKIP_ADDRESS_LABEL = 'Collecting in person at Kottoli Showroom (no address required)';
const COLLECTING_AT_KOTTOLI =
  'Pickup at Mall of Decor, Mavoor Road, Kottoli, Kozhikode (Mon–Sat 10–8, Sun 11–7).';
const EST_COURIER_TEXT = 'Est. 3–6 business days across India';
const EST_KOZHIKODE_TEXT = 'Est. Same-day or next-day Kozhikode dispatch';
const EST_PICKUP_TEXT = 'Ready today during showroom hours';
const QTY_PREFIX = 'Qty';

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

  const savedMeta = customer?.defaultAddressMeta ?? {};

  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(2);
  const [addressKind, setAddressKind] = useState<AddressKind>(
    savedMeta.addressType === 'Work' || savedMeta.addressType === 'Other'
      ? savedMeta.addressType
      : 'Home',
  );
  const [customerName, setCustomerName] = useState<string | null>(null);
  const [customerPhone, setCustomerPhone] = useState<string | null>(null);
  const [alternatePhone, setAlternatePhone] = useState<string | null>(null);
  const [customerEmail, setCustomerEmail] = useState<string | null>(null);

  const [houseNo, setHouseNo] = useState<string | null>(null);
  const [building, setBuilding] = useState<string | null>(null);
  const [floor, setFloor] = useState<string | null>(null);
  const [street, setStreet] = useState<string | null>(null);
  const [area, setArea] = useState<string | null>(null);
  const [landmark, setLandmark] = useState<string | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const [district, setDistrict] = useState<string | null>(null);
  const [stateName, setStateName] = useState<string | null>(null);
  const [pincode, setPincode] = useState<string | null>(null);
  const [liftAvailable, setLiftAvailable] = useState(Boolean(savedMeta.liftAvailable));
  const [vehicleAccess, setVehicleAccess] = useState<string>(
    typeof savedMeta.vehicleAccess === 'string' && savedMeta.vehicleAccess
      ? savedMeta.vehicleAccess
      : VEHICLE_OPTIONS[0],
  );
  const [preferredTime, setPreferredTime] = useState<string>(
    typeof savedMeta.preferredTime === 'string' && savedMeta.preferredTime
      ? savedMeta.preferredTime
      : PREFERRED_TIMES[0],
  );
  const [deliveryInstructions, setDeliveryInstructions] = useState<string>(
    typeof savedMeta.deliveryInstructions === 'string' ? savedMeta.deliveryInstructions : '',
  );
  const [saveAddress, setSaveAddress] = useState(true);
  const [billingSame, setBillingSame] = useState(true);
  const [notes, setNotes] = useState('');
  const [locationHint, setLocationHint] = useState('');

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('kozhikode_local');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('showroom_pickup');
  const [razorpayEnabled, setRazorpayEnabled] = useState(false);
  const [razorpayKeyId, setRazorpayKeyId] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const effectiveName = customerName ?? (savedMeta.recipientName as string) ?? customer?.name ?? '';
  const effectivePhone =
    customerPhone ?? (savedMeta.recipientPhone as string) ?? customer?.phone ?? '';
  const effectiveAltPhone = alternatePhone ?? (savedMeta.alternatePhone as string) ?? '';
  const effectiveEmail = customerEmail ?? customer?.email ?? '';

  const effectiveHouseNo = houseNo ?? (savedMeta.houseNo as string) ?? '';
  const effectiveBuilding = building ?? (savedMeta.building as string) ?? '';
  const effectiveFloor = floor ?? (savedMeta.floor as string) ?? '';
  const effectiveStreet =
    street ?? (savedMeta.street as string) ?? customer?.defaultAddressLine ?? '';
  const effectiveArea = area ?? (savedMeta.area as string) ?? '';
  const effectiveLandmark = landmark ?? (savedMeta.landmark as string) ?? '';
  const effectiveCity = city ?? customer?.defaultCity ?? 'Kozhikode';
  const effectiveDistrict = district ?? (savedMeta.district as string) ?? 'Kozhikode';
  const effectiveState = stateName ?? customer?.defaultState ?? 'Kerala';
  const effectivePincode = pincode ?? customer?.defaultPincode ?? '';

  const composedAddressLine = [
    effectiveHouseNo,
    effectiveBuilding,
    effectiveFloor ? `Floor ${effectiveFloor}` : '',
    effectiveStreet,
    effectiveArea,
    effectiveLandmark ? `Near ${effectiveLandmark}` : '',
  ]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');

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
        // Keep Showroom Pickup available when Razorpay config is absent
      });
    return () => {
      active = false;
    };
  }, []);

  const isShowroomPickup = isShowroomPickupOrder(deliveryMethod, paymentMethod);
  const shippingInr = calculateShippingInr(deliveryMethod, effectiveCity, effectivePincode);
  const totalInr = subtotalInr + shippingInr;
  const requiresAddress = !isShowroomPickup;
  const isKozhikodePin = isKozhikodePinOrCity(effectiveCity, effectivePincode);

  const estimatedDeliveryText = isShowroomPickup
    ? EST_PICKUP_TEXT
    : deliveryMethod === 'kozhikode_local'
      ? EST_KOZHIKODE_TEXT
      : EST_COURIER_TEXT;

  function handleUseCurrentLocation() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationHint(LOCATION_UNAVAILABLE_NOTE);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lng = pos.coords.longitude.toFixed(4);
        setLocationHint(`${LOCATION_DETECTED_NOTE} (${lat}, ${lng})`);
        if (!city && !pincode) {
          setCity('Kozhikode');
          setDistrict('Kozhikode');
          setStateName('Kerala');
        }
      },
      () => {
        setLocationHint(LOCATION_UNAVAILABLE_NOTE);
      },
      { timeout: 6000 },
    );
  }

  function handleContinueToStep3() {
    setErrorMessage(null);
    if (!customer) {
      openAuthModal('login');
      return;
    }
    if (effectiveName.trim().length < 2) {
      setErrorMessage(content.checkoutPage.validationNameRequired);
      setActiveStep(1);
      return;
    }
    if (effectivePhone.replace(/\D/g, '').length < 10) {
      setErrorMessage(content.checkoutPage.validationPhoneInvalid);
      setActiveStep(1);
      return;
    }
    if (
      deliveryMethod !== 'showroom_pickup' &&
      (!composedAddressLine.trim() || !effectiveCity.trim() || effectivePincode.trim().length < 6)
    ) {
      setErrorMessage(content.checkoutPage.validationAddressRequired);
      return;
    }
    setActiveStep(3);
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-[#eae5d9] bg-white px-6 py-16 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#efe9db] text-[#a44a1d]">
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-serif text-2xl font-semibold text-[#1e1b16]">
          {content.checkoutPage.emptyTitle}
        </h2>
        <p className="mt-2 text-sm text-[#6b655b]">{content.checkoutPage.emptyDescription}</p>
        <Link
          href="/products"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-[#a44a1d] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#8d3e17]"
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
      setActiveStep(1);
      return;
    }
    if (effectivePhone.replace(/\D/g, '').length < 10) {
      setErrorMessage(content.checkoutPage.validationPhoneInvalid);
      setActiveStep(1);
      return;
    }
    if (isShowroomPickup && (!effectiveEmail.trim() || !effectiveEmail.includes('@'))) {
      setErrorMessage(content.checkoutPage.validationEmailRequiredForPickup);
      setActiveStep(1);
      return;
    }
    if (
      requiresAddress &&
      (!composedAddressLine.trim() || !effectiveCity.trim() || effectivePincode.trim().length < 6)
    ) {
      setErrorMessage(content.checkoutPage.validationAddressRequired);
      setActiveStep(2);
      return;
    }

    setSubmitting(true);
    try {
      const combinedNotes = [deliveryInstructions.trim(), notes.trim()].filter(Boolean).join(' · ');

      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: effectiveName,
          customerPhone: effectivePhone,
          customerEmail: effectiveEmail,
          addressLine: composedAddressLine,
          city: effectiveCity,
          state: effectiveState,
          pincode: effectivePincode,
          notes: combinedNotes,
          saveAddress,
          addressMeta: {
            addressType: addressKind,
            recipientName: effectiveName,
            recipientPhone: effectivePhone,
            alternatePhone: effectiveAltPhone,
            houseNo: effectiveHouseNo,
            building: effectiveBuilding,
            floor: effectiveFloor,
            street: effectiveStreet,
            area: effectiveArea,
            landmark: effectiveLandmark,
            district: effectiveDistrict,
            liftAvailable,
            vehicleAccess,
            preferredTime,
            deliveryInstructions,
          },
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
          color: '#a44a1d',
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

  const verifiedContactText = [effectiveName, effectivePhone, effectiveEmail]
    .filter(Boolean)
    .join(' · ');
  const deliveringToPreview = isShowroomPickup
    ? COLLECTING_AT_KOTTOLI
    : composedAddressLine
      ? `${composedAddressLine}, ${effectiveCity}, ${effectiveState} ${effectivePincode}`.trim()
      : content.checkoutPage.deliveringToEmpty;
  const estLabel = `${content.checkoutPage.estimatedDeliveryPrefix} ${estimatedDeliveryText}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Page 9 3-Step Indicator Bar */}
      <div className="flex flex-wrap items-center gap-3 border-b border-[#eae5d9] pb-5">
        {[
          { step: 1 as const, num: STEP_NUM_1, label: content.checkoutPage.step1Title },
          { step: 2 as const, num: STEP_NUM_2, label: content.checkoutPage.step2Title },
          { step: 3 as const, num: STEP_NUM_3, label: content.checkoutPage.step3Title },
        ].map((item) => {
          const isCurrent = activeStep === item.step;
          const isDone = activeStep > item.step;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => setActiveStep(item.step)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                isCurrent
                  ? 'border-[#1e1b16] bg-[#1e1b16] text-white'
                  : isDone
                    ? 'border-[#343d32]/30 bg-[#343d32]/10 text-[#343d32]'
                    : 'border-[#eae5d9] bg-white text-[#6b655b] hover:text-[#1e1b16]'
              }`}
            >
              <span>{item.num}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Customer Auth Verification Card */}
          {authLoading ? (
            <div className="h-20 animate-pulse rounded-2xl border border-[#eae5d9] bg-white" />
          ) : customer ? (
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
                  onClick={() => void logout()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#eae5d9] bg-white px-4 text-xs font-semibold text-[#1e1b16] hover:bg-[#efe9db]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{content.checkoutPage.authSwitchAccountLabel}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#a44a1d]/30 bg-[#f1ecdf] p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#a44a1d] text-white">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-[#1e1b16]">
                      {content.checkoutPage.authBannerHeading}
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#6b655b]">
                      {content.checkoutPage.authBannerSubtext}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#1e1b16] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#a44a1d]"
                >
                  {content.checkoutPage.authOpenCta}
                </button>
              </div>
            </div>
          )}

          {/* Step 1: Contact */}
          <section className="rounded-2xl border border-[#eae5d9] bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-serif text-xl font-semibold text-[#1e1b16]">{STEP_1_HEADER}</h2>
              {activeStep !== 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className="text-xs font-semibold text-[#a44a1d] hover:underline"
                >
                  {content.checkoutPage.editLabel}
                </button>
              ) : null}
            </div>

            {activeStep !== 1 && verifiedContactText ? (
              <p className="mt-2 text-xs text-[#6b655b]">{verifiedContactText}</p>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="chk-name"
                    className="mb-1.5 block text-xs font-semibold text-[#1e1b16]"
                  >
                    {content.checkoutPage.recipientNameLabel}
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={effectiveName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={content.checkoutPage.namePlaceholder}
                    className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="chk-phone"
                    className="mb-1.5 block text-xs font-semibold text-[#1e1b16]"
                  >
                    {content.checkoutPage.recipientMobileLabel}
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    required
                    value={effectivePhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder={content.checkoutPage.phonePlaceholder}
                    className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="chk-email"
                    className="mb-1.5 block text-xs font-semibold text-[#1e1b16]"
                  >
                    {isShowroomPickup
                      ? content.checkoutPage.emailRequiredLabel
                      : content.checkoutPage.emailLabel}
                  </label>
                  <input
                    id="chk-email"
                    type="email"
                    required={isShowroomPickup}
                    value={effectiveEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder={content.checkoutPage.emailPlaceholder}
                    className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                  />
                  {isShowroomPickup ? (
                    <p className="mt-1 text-[11px] text-[#6b655b]">
                      {content.checkoutPage.emailPickupHint}
                    </p>
                  ) : null}
                </div>
              </div>
            )}
          </section>

          {/* Step 2: Delivery Address */}
          <section className="rounded-2xl border border-[#eae5d9] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#1e1b16]">{STEP_2_HEADER}</h2>
                <p className="text-[11px] text-[#6b655b]">
                  {content.checkoutPage.requiredMarkNote}
                </p>
              </div>
              {activeStep !== 2 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep(2)}
                  className="text-xs font-semibold text-[#a44a1d] hover:underline"
                >
                  {content.checkoutPage.editLabel}
                </button>
              ) : null}
            </div>

            {activeStep !== 2 ? (
              <p className="mt-2 text-xs text-[#6b655b]">{deliveringToPreview}</p>
            ) : (
              <div className="mt-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {ADDRESS_KINDS.map((kind) => (
                      <button
                        key={kind.id}
                        type="button"
                        onClick={() => setAddressKind(kind.id)}
                        className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                          addressKind === kind.id
                            ? 'border-[#1e1b16] bg-[#1e1b16] text-white'
                            : 'border-[#eae5d9] bg-[#f7f4ec] text-[#1e1b16] hover:bg-[#efe9db]'
                        }`}
                      >
                        {kind.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#a44a1d] hover:underline"
                  >
                    <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{content.checkoutPage.useLocationLabel}</span>
                  </button>
                </div>

                {locationHint ? (
                  <p className="rounded-xl bg-[#f1ecdf] px-3.5 py-2 text-xs text-[#6b655b]">
                    {locationHint}
                  </p>
                ) : null}

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-4 py-3 text-xs font-semibold text-[#1e1b16]">
                  <input
                    type="checkbox"
                    checked={deliveryMethod === 'showroom_pickup'}
                    onChange={(event) => {
                      if (event.target.checked) {
                        setDeliveryMethod('showroom_pickup');
                      } else {
                        setDeliveryMethod(isKozhikodePin ? 'kozhikode_local' : 'india_courier');
                      }
                    }}
                    className="h-4 w-4 accent-[#a44a1d]"
                  />
                  <span>{PICKUP_SKIP_ADDRESS_LABEL}</span>
                </label>

                {deliveryMethod !== 'showroom_pickup' ? (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="chk-house"
                          className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                        >
                          {content.checkoutPage.houseNoLabel}
                        </label>
                        <input
                          id="chk-house"
                          type="text"
                          value={effectiveHouseNo}
                          onChange={(e) => setHouseNo(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="chk-building"
                          className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                        >
                          {content.checkoutPage.buildingLabel}
                        </label>
                        <input
                          id="chk-building"
                          type="text"
                          value={effectiveBuilding}
                          onChange={(e) => setBuilding(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="chk-floor"
                          className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                        >
                          {content.checkoutPage.floorLabel}
                        </label>
                        <input
                          id="chk-floor"
                          type="text"
                          value={effectiveFloor}
                          onChange={(e) => setFloor(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="chk-street"
                          className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                        >
                          {content.checkoutPage.streetLabel}
                        </label>
                        <input
                          id="chk-street"
                          type="text"
                          value={effectiveStreet}
                          onChange={(e) => setStreet(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="chk-area"
                          className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                        >
                          {content.checkoutPage.areaLabel}
                        </label>
                        <input
                          id="chk-area"
                          type="text"
                          value={effectiveArea}
                          onChange={(e) => setArea(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="chk-landmark"
                          className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                        >
                          {content.checkoutPage.landmarkLabel}
                        </label>
                        <input
                          id="chk-landmark"
                          type="text"
                          value={effectiveLandmark}
                          onChange={(e) => setLandmark(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="chk-alt-phone"
                          className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                        >
                          {content.checkoutPage.alternateMobileLabel}
                        </label>
                        <input
                          id="chk-alt-phone"
                          type="tel"
                          value={effectiveAltPhone}
                          onChange={(e) => setAlternatePhone(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                      <div>
                        <label
                          htmlFor="chk-city"
                          className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                        >
                          {content.checkoutPage.cityLabel}
                        </label>
                        <input
                          id="chk-city"
                          type="text"
                          value={effectiveCity}
                          onChange={(e) => setCity(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="chk-district"
                          className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                        >
                          {content.checkoutPage.districtLabel}
                        </label>
                        <input
                          id="chk-district"
                          type="text"
                          value={effectiveDistrict}
                          onChange={(e) => setDistrict(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="chk-state"
                          className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                        >
                          {content.checkoutPage.stateLabel}
                        </label>
                        <input
                          id="chk-state"
                          type="text"
                          value={effectiveState}
                          onChange={(e) => setStateName(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="chk-pin"
                          className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                        >
                          {content.checkoutPage.pincodeLabel}
                        </label>
                        <input
                          id="chk-pin"
                          type="text"
                          maxLength={6}
                          value={effectivePincode}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPincode(val);
                            if (val.startsWith('673')) {
                              setDeliveryMethod('kozhikode_local');
                            } else if (val.length >= 6 && deliveryMethod === 'kozhikode_local') {
                              setDeliveryMethod('india_courier');
                            }
                          }}
                          placeholder={content.checkoutPage.pincodePlaceholder}
                          className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    {isKozhikodePin ? (
                      <p className="inline-flex items-center gap-1.5 rounded-full bg-[#343d32]/10 px-3 py-1 text-xs font-semibold text-[#343d32]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{KOZHIKODE_PIN_OK_BADGE}</span>
                      </p>
                    ) : null}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="chk-vehicle"
                          className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                        >
                          {content.checkoutPage.vehicleAccessLabel}
                        </label>
                        <select
                          id="chk-vehicle"
                          value={vehicleAccess}
                          onChange={(e) => setVehicleAccess(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                        >
                          {VEHICLE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="chk-time"
                          className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                        >
                          {content.checkoutPage.preferredTimeLabel}
                        </label>
                        <select
                          id="chk-time"
                          value={preferredTime}
                          onChange={(e) => setPreferredTime(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                        >
                          {PREFERRED_TIMES.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#1e1b16]">
                        <input
                          type="checkbox"
                          checked={liftAvailable}
                          onChange={(e) => setLiftAvailable(e.target.checked)}
                          className="h-4 w-4 accent-[#a44a1d]"
                        />
                        <span>{content.checkoutPage.liftLabel}</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#1e1b16]">
                        <input
                          type="checkbox"
                          checked={saveAddress}
                          onChange={(e) => setSaveAddress(e.target.checked)}
                          className="h-4 w-4 accent-[#a44a1d]"
                        />
                        <span>{content.checkoutPage.saveAddressLabel}</span>
                      </label>
                    </div>

                    <div>
                      <label
                        htmlFor="chk-instr"
                        className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                      >
                        {content.checkoutPage.deliveryInstructionsLabel}
                      </label>
                      <input
                        id="chk-instr"
                        type="text"
                        value={deliveryInstructions}
                        onChange={(e) => setDeliveryInstructions(e.target.value)}
                        placeholder={content.checkoutPage.notesPlaceholder}
                        className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#eae5d9] pt-4">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-[#6b655b]">
                    <input
                      type="checkbox"
                      checked={billingSame}
                      onChange={(e) => setBillingSame(e.target.checked)}
                      className="h-4 w-4 accent-[#a44a1d]"
                    />
                    <span>{content.checkoutPage.billingSameLabel}</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleContinueToStep3}
                    className="inline-flex h-11 items-center justify-center rounded-full bg-[#1e1b16] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#a44a1d]"
                  >
                    {content.checkoutPage.continueToPaymentCta}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Step 3: Delivery & Payment */}
          <section className="rounded-2xl border border-[#eae5d9] bg-white p-6">
            <h2 className="font-serif text-xl font-semibold text-[#1e1b16]">{STEP_3_HEADER}</h2>

            <div className="mt-5 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6b655b]">
                  {content.checkoutPage.deliveryHeading}
                </p>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#eae5d9] bg-[#f7f4ec] p-4 transition-colors has-[:checked]:border-[#a44a1d] has-[:checked]:bg-white">
                  <input
                    type="radio"
                    name="deliveryMethod"
                    checked={deliveryMethod === 'showroom_pickup'}
                    onChange={() => setDeliveryMethod('showroom_pickup')}
                    className="mt-0.5 accent-[#a44a1d]"
                  />
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold text-[#1e1b16]">
                      <Store className="h-4 w-4 text-[#a44a1d]" aria-hidden="true" />
                      <span>{content.checkoutPage.deliveryPickupTitle}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#6b655b]">
                      {content.checkoutPage.deliveryPickupDesc}
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#eae5d9] bg-[#f7f4ec] p-4 transition-colors has-[:checked]:border-[#a44a1d] has-[:checked]:bg-white">
                  <input
                    type="radio"
                    name="deliveryMethod"
                    checked={deliveryMethod === 'kozhikode_local'}
                    onChange={() => setDeliveryMethod('kozhikode_local')}
                    className="mt-0.5 accent-[#a44a1d]"
                  />
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold text-[#1e1b16]">
                      <Truck className="h-4 w-4 text-[#343d32]" aria-hidden="true" />
                      <span>{content.checkoutPage.deliveryKozhikodeTitle}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#6b655b]">
                      {content.checkoutPage.deliveryKozhikodeDesc}
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#eae5d9] bg-[#f7f4ec] p-4 transition-colors has-[:checked]:border-[#a44a1d] has-[:checked]:bg-white">
                  <input
                    type="radio"
                    name="deliveryMethod"
                    checked={deliveryMethod === 'india_courier'}
                    onChange={() => setDeliveryMethod('india_courier')}
                    className="mt-0.5 accent-[#a44a1d]"
                  />
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold text-[#1e1b16]">
                      <Truck className="h-4 w-4 text-[#6b655b]" aria-hidden="true" />
                      <span>{content.checkoutPage.deliveryCourierTitle}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#6b655b]">
                      {content.checkoutPage.deliveryCourierDesc}
                    </p>
                  </div>
                </label>
              </div>

              <div className="space-y-3 border-t border-[#eae5d9] pt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6b655b]">
                  {content.checkoutPage.paymentHeading}
                </p>

                {razorpayEnabled ? (
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#eae5d9] bg-[#f7f4ec] p-4 transition-colors has-[:checked]:border-[#a44a1d] has-[:checked]:bg-white">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'razorpay'}
                      onChange={() => setPaymentMethod('razorpay')}
                      className="mt-0.5 accent-[#a44a1d]"
                    />
                    <div>
                      <p className="flex items-center gap-2 text-sm font-semibold text-[#1e1b16]">
                        <CreditCard className="h-4 w-4 text-[#a44a1d]" aria-hidden="true" />
                        <span>{content.checkoutPage.paymentRazorpayTitle}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-[#6b655b]">
                        {content.checkoutPage.paymentRazorpayDesc}
                      </p>
                    </div>
                  </label>
                ) : (
                  <p className="rounded-xl border border-[#eae5d9] bg-[#f1ecdf] px-4 py-3 text-xs text-[#6b655b]">
                    {content.checkoutPage.paymentRazorpayUnavailable}
                  </p>
                )}

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#eae5d9] bg-[#f7f4ec] p-4 transition-colors has-[:checked]:border-[#a44a1d] has-[:checked]:bg-white">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'showroom_pickup'}
                    onChange={() => {
                      setPaymentMethod('showroom_pickup');
                      setDeliveryMethod('showroom_pickup');
                    }}
                    className="mt-0.5 accent-[#a44a1d]"
                  />
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold text-[#1e1b16]">
                      <Store className="h-4 w-4 text-[#343d32]" aria-hidden="true" />
                      <span>{content.checkoutPage.paymentShowroomTitle}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#6b655b]">
                      {content.checkoutPage.paymentShowroomDesc}
                    </p>
                  </div>
                </label>

                <div>
                  <label
                    htmlFor="chk-notes"
                    className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                  >
                    {content.checkoutPage.notesLabel}
                  </label>
                  <input
                    id="chk-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={content.checkoutPage.notesPlaceholder}
                    className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Right Column: Delivering to Preview + Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-5">
            <div className="rounded-2xl border border-[#eae5d9] bg-[#f1ecdf] p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#a44a1d]">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>{content.checkoutPage.deliveringToHeading}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#1e1b16]">{deliveringToPreview}</p>
              <p className="mt-2 text-xs font-medium text-[#343d32]">{estLabel}</p>
            </div>

            <div className="rounded-2xl border border-[#eae5d9] bg-white p-6">
              <h2 className="font-serif text-xl font-semibold text-[#1e1b16]">
                {content.checkoutPage.summaryHeading}
              </h2>

              <ul className="mt-4 divide-y divide-[#eae5d9]">
                {items.map((item) => {
                  const qtyLine = `${QTY_PREFIX}: ${item.quantity}`;
                  return (
                    <li key={item.slug} className="flex items-center gap-3 py-3">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#eae5d9] bg-[#f1ecdf]">
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#1e1b16]">{item.name}</p>
                        <p className="text-[11px] text-[#6b655b]">{qtyLine}</p>
                      </div>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-[#1e1b16]">
                        {formatInrPrice(item.price * item.quantity)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <dl className="mt-4 space-y-2 border-t border-[#eae5d9] pt-4 text-sm">
                <div className="flex justify-between text-[#6b655b]">
                  <dt>{content.checkoutPage.subtotalLabel}</dt>
                  <dd className="font-medium tabular-nums text-[#1e1b16]">
                    {formatInrPrice(subtotalInr)}
                  </dd>
                </div>
                <div className="flex justify-between text-[#6b655b]">
                  <dt>{content.checkoutPage.shippingLabel}</dt>
                  <dd className="font-semibold text-[#343d32]">
                    {shippingInr === 0
                      ? content.checkoutPage.freeShippingLabel
                      : formatInrPrice(shippingInr)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#eae5d9] pt-3 text-base font-bold text-[#1e1b16]">
                  <dt>{content.checkoutPage.totalLabel}</dt>
                  <dd className="tabular-nums">{formatInrPrice(totalInr)}</dd>
                </div>
              </dl>

              {errorMessage ? (
                <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {errorMessage}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-full bg-[#a44a1d] px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#8d3e17] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting
                  ? content.checkoutPage.placingOrderLabel
                  : paymentMethod === 'razorpay'
                    ? content.checkoutPage.placeOrderRazorpayCta
                    : content.checkoutPage.placeOrderShowroomCta}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}
