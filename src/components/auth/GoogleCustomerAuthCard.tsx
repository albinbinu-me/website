'use client';

import { useEffect, useState, type KeyboardEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, LogOut, ShieldCheck } from 'lucide-react';
import { content } from '@/content/site';
import type { PortalCustomer } from '@/lib/auth';
import {
  consumeGoogleRedirectIdToken,
  signInWithGoogleFirebase,
  signOutFirebaseClient,
  type FirebaseClientConfig,
} from '@/lib/firebase-client';

export const CUSTOMER_AUTH_EVENT = 'mod-customer-auth-changed';

function notifyCustomerAuthChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CUSTOMER_AUTH_EVENT));
  }
}

interface GoogleCustomerAuthCardProps {
  customer: PortalCustomer | null;
  authEnabled: boolean;
  firebaseConfig: FirebaseClientConfig | null;
  loading: boolean;
  defaultMode?: 'login' | 'signup';
  onCustomerChange: (customer: PortalCustomer | null) => void;
}

export function GoogleCustomerAuthCard({
  customer,
  authEnabled,
  firebaseConfig,
  loading,
  defaultMode = 'login',
  onCustomerChange,
}: GoogleCustomerAuthCardProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(defaultMode);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const canUseGoogle = Boolean(authEnabled && firebaseConfig);

  async function exchangeTokenWithServer(idToken: string) {
    const res = await fetch('/api/auth/customer/firebase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      customer?: PortalCustomer;
      error?: string;
    };
    if (!res.ok || !json.customer) {
      throw new Error(json.error || content.adminPortal.common.genericError);
    }
    notifyCustomerAuthChanged();
    onCustomerChange(json.customer);
  }

  useEffect(() => {
    if (!firebaseConfig) {
      return;
    }
    let active = true;
    consumeGoogleRedirectIdToken(firebaseConfig)
      .then(async (idToken) => {
        if (!active || !idToken) {
          return;
        }
        setBusy(true);
        try {
          await exchangeTokenWithServer(idToken);
        } catch (err) {
          if (active) {
            setAuthError(
              err instanceof Error ? err.message : content.adminPortal.common.genericError,
            );
          }
        } finally {
          if (active) {
            setBusy(false);
          }
        }
      })
      .catch(() => {
        // Ignore silent redirect probe errors
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseConfig]);

  async function handleGoogleSignIn() {
    if (!firebaseConfig) {
      setAuthError(content.checkoutPage.authUnavailableLabel);
      return;
    }
    setAuthError(null);
    setBusy(true);
    try {
      const idToken = await signInWithGoogleFirebase(firebaseConfig);
      await exchangeTokenWithServer(idToken);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : content.adminPortal.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  async function handleEmailAuthSubmit() {
    setAuthError(null);
    setBusy(true);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/customer/signup' : '/api/auth/customer/login';
      const payload =
        mode === 'signup' ? { name: fullName, email, phone, password } : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as {
        customer?: PortalCustomer;
        error?: string;
      };
      if (!res.ok || !json.customer) {
        setAuthError(json.error || content.adminPortal.common.genericError);
        return;
      }

      notifyCustomerAuthChanged();
      onCustomerChange(json.customer);
    } catch {
      setAuthError(content.adminPortal.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      if (!busy) {
        void handleEmailAuthSubmit();
      }
    }
  }

  async function handleSignOut() {
    setAuthError(null);
    setBusy(true);
    try {
      await fetch('/api/auth/customer/logout', { method: 'POST' });
      await signOutFirebaseClient(firebaseConfig).catch(() => {
        // Non-blocking client sign-out cleanup
      });
      notifyCustomerAuthChanged();
      onCustomerChange(null);
    } catch {
      setAuthError(content.adminPortal.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-xs">
        <div className="h-5 w-48 animate-pulse rounded bg-[#f2f0eb]" />
        <div className="mt-2 h-4 w-72 animate-pulse rounded bg-[#f7f5f0]" />
      </div>
    );
  }

  if (customer) {
    return (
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
            disabled={busy}
            onClick={handleSignOut}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d6d3cb] bg-white px-3.5 text-xs font-semibold text-[#1d1d1f] transition-colors hover:bg-[#faf9f6] disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{content.checkoutPage.authSwitchAccountLabel}</span>
          </button>
        </div>
        {authError ? (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {authError}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#e2c25d]/70 bg-[#faf8f2] p-6 shadow-xs">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f5c518]/20 text-[#9a7b16]">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-[#1d1d1f]">
            {content.checkoutPage.authSectionTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#52525b]">
            {content.checkoutPage.authSectionDesc}
          </p>

          {/* Login / Sign Up Mode Tabs */}
          <div className="mt-4 inline-flex rounded-xl border border-[#e5e2dc] bg-white p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setAuthError(null);
              }}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'login' ? 'bg-[#1d1d1f] text-white' : 'text-[#52525b] hover:text-[#1d1d1f]'
              }`}
            >
              {content.checkoutPage.authLoginTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setAuthError(null);
              }}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-[#1d1d1f] text-white'
                  : 'text-[#52525b] hover:text-[#1d1d1f]'
              }`}
            >
              {content.checkoutPage.authSignupTab}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {mode === 'signup' ? (
              <>
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]"
                  >
                    {content.checkoutPage.authFullNameLabel}
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    onKeyDown={handleInputKeyDown}
                    placeholder={content.checkoutPage.authFullNamePlaceholder}
                    className="mt-1 h-10 w-full rounded-xl border border-[#d2d2d7] bg-white px-3 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="auth-phone"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]"
                  >
                    {content.checkoutPage.authPhoneLabel}
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    onKeyDown={handleInputKeyDown}
                    placeholder={content.checkoutPage.authPhonePlaceholder}
                    className="mt-1 h-10 w-full rounded-xl border border-[#d2d2d7] bg-white px-3 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:outline-none"
                  />
                </div>
              </>
            ) : null}

            <div className={mode === 'signup' ? '' : 'sm:col-span-2'}>
              <label
                htmlFor="auth-email"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]"
              >
                {content.checkoutPage.authEmailLabel}
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder={content.checkoutPage.authEmailPlaceholder}
                className="mt-1 h-10 w-full rounded-xl border border-[#d2d2d7] bg-white px-3 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:outline-none"
              />
            </div>

            <div className={mode === 'signup' ? '' : 'sm:col-span-2'}>
              <label
                htmlFor="auth-password"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]"
              >
                {content.checkoutPage.authPasswordLabel}
              </label>
              <div className="relative mt-1">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder={content.checkoutPage.authPasswordPlaceholder}
                  className="h-10 w-full rounded-xl border border-[#d2d2d7] bg-white pl-3 pr-10 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={content.checkoutPage.authPasswordLabel}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6e6e73] hover:text-[#1d1d1f]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {authError ? (
            <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {authError}
            </p>
          ) : null}

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              disabled={busy}
              onClick={handleEmailAuthSubmit}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-[#1d1d1f] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#333336] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy
                ? mode === 'signup'
                  ? content.checkoutPage.authSigningUpLabel
                  : content.checkoutPage.authLoggingInLabel
                : mode === 'signup'
                  ? content.checkoutPage.authSignupSubmitCta
                  : content.checkoutPage.authLoginSubmitCta}
            </button>

            <span className="text-center text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
              {content.checkoutPage.authDividerLabel}
            </span>

            <button
              type="button"
              disabled={!canUseGoogle || busy}
              onClick={handleGoogleSignIn}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2.5 rounded-xl border border-[#d2d2d7] bg-white px-4 text-xs font-semibold text-[#1d1d1f] shadow-xs transition-all hover:border-[#1d1d1f]/40 hover:bg-[#fbfbfd] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.08.72-2.46 1.15-4.23 1.15-3.25 0-6.01-2.19-7-5.14H1.01v3.14C3.05 21.18 7.21 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5 14c-.25-.72-.39-1.49-.39-2.29s.14-1.57.39-2.29V6.28H1.01A11.97 11.97 0 0 0 0 11.71c0 1.93.46 3.75 1.01 5.43L5 14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.58c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.09 15.3 0 12 0 7.21 0 3.05 2.82 1.01 6.28L5 9.42C5.99 6.77 8.75 4.58 12 4.58Z"
                />
              </svg>
              <span>
                {busy
                  ? content.checkoutPage.authVerifyingLabel
                  : content.checkoutPage.authButtonLabel}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
