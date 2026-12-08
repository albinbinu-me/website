'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, LogOut, ShieldCheck } from 'lucide-react';
import { content } from '@/content/site';
import type { PortalCustomer } from '@/lib/auth';
import {
  consumeGoogleRedirectIdToken,
  signInWithGoogleFirebase,
  signOutFirebaseClient,
  type FirebaseClientConfig,
} from '@/lib/firebase-client';

interface GoogleCustomerAuthCardProps {
  customer: PortalCustomer | null;
  authEnabled: boolean;
  firebaseConfig: FirebaseClientConfig | null;
  loading: boolean;
  onCustomerChange: (customer: PortalCustomer | null) => void;
}

export function GoogleCustomerAuthCard({
  customer,
  authEnabled,
  firebaseConfig,
  loading,
  onCustomerChange,
}: GoogleCustomerAuthCardProps) {
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const canSignIn = Boolean(authEnabled && firebaseConfig);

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

  async function handleSignOut() {
    setAuthError(null);
    setBusy(true);
    try {
      await fetch('/api/auth/customer/logout', { method: 'POST' });
      await signOutFirebaseClient(firebaseConfig).catch(() => {
        // Non-blocking client sign-out cleanup
      });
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
        <div className="flex-1">
          <h2 className="text-base font-semibold text-[#1d1d1f]">
            {content.checkoutPage.authSectionTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#52525b]">
            {canSignIn
              ? content.checkoutPage.authSectionDesc
              : content.checkoutPage.authUnavailableLabel}
          </p>

          {authError ? (
            <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {authError}
            </p>
          ) : null}

          <button
            type="button"
            disabled={!canSignIn || busy}
            onClick={handleGoogleSignIn}
            className="mt-4 inline-flex h-11 items-center justify-center gap-2.5 rounded-xl border border-[#d2d2d7] bg-white px-5 text-sm font-semibold text-[#1d1d1f] shadow-xs transition-all hover:border-[#1d1d1f]/40 hover:bg-[#fbfbfd] disabled:cursor-not-allowed disabled:opacity-50"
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
  );
}
