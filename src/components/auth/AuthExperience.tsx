'use client';

import Image from 'next/image';
import { useState, type KeyboardEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useCustomerAuth, type AuthModalMode } from '@/components/auth/CustomerAuthProvider';
import { content } from '@/content/site';
import type { PortalCustomer } from '@/lib/auth';
import { signInWithGoogleFirebase } from '@/lib/firebase-client';

type FlowStep = 'identify' | 'password' | 'google_only' | 'signup' | 'forgot' | 'reset';

interface AuthExperienceProps {
  defaultMode?: AuthModalMode;
  onSuccess?: (customer: PortalCustomer) => void;
  onClose?: () => void;
  variant?: 'modal' | 'page';
}

function getPasswordStrength(value: string): {
  score: 0 | 1 | 2 | 3;
  label: string;
} {
  if (!value) {
    return { score: 0, label: '' };
  }
  const hasLength = value.length >= 8;
  const hasMix = /\d/.test(value) || /[^A-Za-z0-9]/.test(value);
  const hasUpperLower = /[a-z]/.test(value) && /[A-Z]/.test(value);

  if (!hasLength) {
    return { score: 1, label: content.checkoutPage.authStrengthWeak };
  }
  if (hasMix && hasUpperLower) {
    return { score: 3, label: content.checkoutPage.authStrengthStrong };
  }
  return { score: 2, label: content.checkoutPage.authStrengthFair };
}

export function AuthExperience({
  defaultMode = 'login',
  onSuccess,
  onClose,
  variant = 'modal',
}: AuthExperienceProps) {
  const { authEnabled, firebaseConfig, setCustomer } = useCustomerAuth();

  const [step, setStep] = useState<FlowStep>(defaultMode === 'signup' ? 'signup' : 'identify');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const canUseGoogle = Boolean(authEnabled && firebaseConfig);
  const strength = getPasswordStrength(password);

  function finishAuth(signedInCustomer: PortalCustomer) {
    setCustomer(signedInCustomer);
    onSuccess?.(signedInCustomer);
  }

  async function handleGoogleAuth() {
    if (!firebaseConfig) {
      setErrorMsg(content.checkoutPage.authUnavailableLabel);
      return;
    }
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      const idToken = await signInWithGoogleFirebase(firebaseConfig);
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
        setErrorMsg(json.error || content.adminPortal.common.genericError);
        return;
      }
      finishAuth(json.customer);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : content.adminPortal.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  async function handleIdentify() {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/auth/customer/identify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        exists?: boolean;
        provider?: 'password' | 'google' | null;
        firstName?: string | null;
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(json.error || content.adminPortal.common.genericError);
        return;
      }
      setFirstName(json.firstName ?? null);
      if (!json.exists) {
        setStep('signup');
        return;
      }
      setStep(json.provider === 'google' ? 'google_only' : 'password');
    } catch {
      setErrorMsg(content.adminPortal.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  async function handlePasswordLogin() {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/customer/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        customer?: PortalCustomer;
        error?: string;
      };
      if (!res.ok || !json.customer) {
        setErrorMsg(json.error || content.adminPortal.common.genericError);
        return;
      }
      finishAuth(json.customer);
    } catch {
      setErrorMsg(content.adminPortal.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  async function handleSignup() {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/customer/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        customer?: PortalCustomer;
        error?: string;
      };
      if (!res.ok || !json.customer) {
        setErrorMsg(json.error || content.adminPortal.common.genericError);
        return;
      }
      finishAuth(json.customer);
    } catch {
      setErrorMsg(content.adminPortal.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  async function handleSendResetCode() {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/customer/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setErrorMsg(json.error || content.adminPortal.common.genericError);
        return;
      }
      setInfoMsg(content.checkoutPage.authResetSuccessHint);
      setStep('reset');
    } catch {
      setErrorMsg(content.adminPortal.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmReset() {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/customer/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          code: resetCode.trim(),
          newPassword: password,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        customer?: PortalCustomer;
        error?: string;
      };
      if (!res.ok || !json.customer) {
        setErrorMsg(json.error || content.adminPortal.common.genericError);
        return;
      }
      finishAuth(json.customer);
    } catch {
      setErrorMsg(content.adminPortal.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  function runCurrentSubmit() {
    if (busy) {
      return;
    }
    if (step === 'identify') {
      void handleIdentify();
    } else if (step === 'password') {
      void handlePasswordLogin();
    } else if (step === 'signup') {
      void handleSignup();
    } else if (step === 'forgot') {
      void handleSendResetCode();
    } else if (step === 'reset') {
      void handleConfirmReset();
    }
  }

  function handleEnter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      runCurrentSubmit();
    }
  }

  const greetingText = firstName
    ? `${content.checkoutPage.authWelcomeBackPrefix} ${firstName}`
    : content.checkoutPage.authLoginTab;

  const heading =
    step === 'signup'
      ? content.checkoutPage.authSignupTab
      : step === 'password' || step === 'google_only'
        ? greetingText
        : step === 'forgot' || step === 'reset'
          ? content.checkoutPage.authForgotPasswordCta
          : content.checkoutPage.authSectionTitle;

  return (
    <div
      className={`relative grid w-full overflow-hidden rounded-3xl border border-[#e6e3dc] bg-white shadow-[0_32px_90px_-20px_rgba(0,0,0,0.35)] md:grid-cols-12 ${
        variant === 'modal' ? 'max-w-3xl' : 'max-w-4xl'
      }`}
    >
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label={content.checkoutPage.authCloseLabel}
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#eceae4] bg-white text-[#52525b] transition-colors hover:bg-[#faf9f6] hover:text-[#1d1d1f]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}

      {/* Left Architectural Luxury Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#18181b] p-8 text-white md:col-span-5 md:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#f5c518]/15 blur-3xl"
        />
        <div>
          <div className="inline-flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 p-1.5 ring-1 ring-white/15">
              <Image
                src={content.brand.logoPath}
                alt={content.brand.logoAlt}
                width={32}
                height={32}
                className="h-full w-full object-contain"
                unoptimized
              />
            </span>
            <span className="text-sm font-bold tracking-wide text-white">{content.brand.name}</span>
          </div>

          <p className="mt-8 text-[11px] font-bold uppercase tracking-[0.2em] text-[#f5c518]">
            {content.checkoutPage.authBrandEyebrow}
          </p>
          <h2 className="mt-2.5 text-2xl font-semibold leading-snug tracking-tight text-white">
            {content.checkoutPage.authBrandTitle}
          </h2>
          <p className="mt-3 text-xs leading-relaxed text-white/70">
            {content.checkoutPage.authBrandSubtitle}
          </p>
        </div>

        <ul className="mt-8 space-y-3 border-t border-white/10 pt-6">
          {content.checkoutPage.authPerks.map((perk) => (
            <li key={perk} className="flex items-start gap-2.5 text-xs text-white/85">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#f5c518]/20 text-[#f5c518]">
                <Check className="h-2.5 w-2.5" aria-hidden="true" />
              </span>
              <span className="leading-relaxed">{perk}</span>
            </li>
          ))}
        </ul>
      </aside>

      {/* Right Interactive Auth Surface */}
      <div className="flex flex-col justify-center p-6 sm:p-9 md:col-span-7">
        {step !== 'identify' && step !== 'signup' ? (
          <button
            type="button"
            onClick={() => {
              setStep('identify');
              setPassword('');
              setResetCode('');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className="mb-4 inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[#6e6e73] transition-colors hover:text-[#1d1d1f]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{content.checkoutPage.authChangeEmailLabel}</span>
          </button>
        ) : null}

        <div className="pr-8">
          <h3 className="text-xl font-semibold tracking-tight text-[#1d1d1f] sm:text-2xl">
            {heading}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#6e6e73]">
            {step === 'google_only'
              ? content.checkoutPage.authGoogleLinkedHint
              : content.checkoutPage.authSectionDesc}
          </p>
        </div>

        {/* Google One-Tap Button on Primary Entry Steps */}
        {step === 'identify' || step === 'signup' || step === 'google_only' ? (
          <div className="mt-6">
            <button
              type="button"
              disabled={!canUseGoogle || busy}
              onClick={handleGoogleAuth}
              className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-[#d6d3cb] bg-white px-4 text-sm font-semibold text-[#1d1d1f] shadow-xs transition-all hover:border-[#1d1d1f]/40 hover:bg-[#faf9f6] disabled:cursor-not-allowed disabled:opacity-50"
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
        ) : null}

        {step === 'identify' || step === 'signup' ? (
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#eceae4]" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#8e8e93]">
              {content.checkoutPage.authDividerLabel}
            </span>
            <span className="h-px flex-1 bg-[#eceae4]" />
          </div>
        ) : null}

        {/* Verified Email Chip on Password / Reset steps */}
        {step === 'password' || step === 'google_only' || step === 'reset' ? (
          <div className="mt-5 flex items-center justify-between rounded-xl border border-[#eceae4] bg-[#faf9f6] px-3.5 py-2.5 text-xs">
            <span className="inline-flex items-center gap-2 truncate font-medium text-[#1d1d1f]">
              <Mail className="h-3.5 w-3.5 text-[#9a7b16]" aria-hidden="true" />
              <span className="truncate">{email}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setStep('identify');
                setPassword('');
                setErrorMsg(null);
              }}
              className="shrink-0 font-semibold text-[#9a7b16] hover:text-[#1d1d1f]"
            >
              {content.checkoutPage.authChangeEmailLabel}
            </button>
          </div>
        ) : null}

        {/* Step Fields */}
        <div className="mt-4 space-y-3.5">
          {step === 'identify' || step === 'forgot' ? (
            <div>
              <label
                htmlFor="modal-auth-email"
                className="block text-xs font-semibold text-[#3f3f46]"
              >
                {content.checkoutPage.authEmailLabel}
              </label>
              <input
                id="modal-auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={handleEnter}
                placeholder={content.checkoutPage.authEmailPlaceholder}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#d6d3cb] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
              />
            </div>
          ) : null}

          {step === 'signup' ? (
            <>
              <div>
                <label
                  htmlFor="modal-auth-name"
                  className="block text-xs font-semibold text-[#3f3f46]"
                >
                  {content.checkoutPage.authFullNameLabel}
                </label>
                <input
                  id="modal-auth-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  onKeyDown={handleEnter}
                  placeholder={content.checkoutPage.authFullNamePlaceholder}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#d6d3cb] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-auth-phone"
                  className="block text-xs font-semibold text-[#3f3f46]"
                >
                  {content.checkoutPage.authPhoneLabel}
                </label>
                <input
                  id="modal-auth-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  onKeyDown={handleEnter}
                  placeholder={content.checkoutPage.authPhonePlaceholder}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#d6d3cb] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-auth-signup-email"
                  className="block text-xs font-semibold text-[#3f3f46]"
                >
                  {content.checkoutPage.authEmailLabel}
                </label>
                <input
                  id="modal-auth-signup-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={handleEnter}
                  placeholder={content.checkoutPage.authEmailPlaceholder}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#d6d3cb] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
                />
              </div>
            </>
          ) : null}

          {step === 'reset' ? (
            <div>
              <label
                htmlFor="modal-auth-reset-code"
                className="block text-xs font-semibold text-[#3f3f46]"
              >
                {content.checkoutPage.authResetCodeLabel}
              </label>
              <input
                id="modal-auth-reset-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                onKeyDown={handleEnter}
                placeholder={content.checkoutPage.authResetCodePlaceholder}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#d6d3cb] bg-[#fbfbfd] px-3.5 text-sm tracking-[0.35em] text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
              />
            </div>
          ) : null}

          {step === 'password' || step === 'signup' || step === 'reset' ? (
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="modal-auth-password"
                  className="block text-xs font-semibold text-[#3f3f46]"
                >
                  {step === 'reset'
                    ? content.checkoutPage.authNewPasswordLabel
                    : content.checkoutPage.authPasswordLabel}
                </label>
                {step === 'password' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setStep('forgot');
                      setPassword('');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="text-xs font-semibold text-[#9a7b16] hover:text-[#1d1d1f]"
                  >
                    {content.checkoutPage.authForgotPasswordCta}
                  </button>
                ) : null}
              </div>

              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8e8e93]"
                  aria-hidden="true"
                />
                <input
                  id="modal-auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={step === 'password' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={handleEnter}
                  placeholder={
                    step === 'password'
                      ? content.checkoutPage.authPasswordPlaceholder
                      : content.checkoutPage.authCreatePasswordPlaceholder
                  }
                  className="h-11 w-full rounded-xl border border-[#d6d3cb] bg-[#fbfbfd] pl-10 pr-10 text-sm text-[#1d1d1f] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={content.checkoutPage.authPasswordLabel}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6e6e73] hover:text-[#1d1d1f]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {step === 'signup' && strength.score > 0 ? (
                <div className="mt-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    <span
                      className={`h-1 rounded-full ${
                        strength.score === 1
                          ? 'bg-red-500'
                          : strength.score === 2
                            ? 'bg-amber-500'
                            : 'bg-emerald-600'
                      }`}
                    />
                    <span
                      className={`h-1 rounded-full ${
                        strength.score === 2
                          ? 'bg-amber-500'
                          : strength.score === 3
                            ? 'bg-emerald-600'
                            : 'bg-[#eceae4]'
                      }`}
                    />
                    <span
                      className={`h-1 rounded-full ${
                        strength.score === 3 ? 'bg-emerald-600' : 'bg-[#eceae4]'
                      }`}
                    />
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-[#6e6e73]">{strength.label}</p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {infoMsg ? (
          <p className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-[#15803d]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{infoMsg}</span>
          </p>
        ) : null}

        {errorMsg ? (
          <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {errorMsg}
          </p>
        ) : null}

        {step !== 'google_only' ? (
          <button
            type="button"
            disabled={busy}
            onClick={runCurrentSubmit}
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#18181b] px-5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#27272a] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>
              {busy
                ? step === 'identify'
                  ? content.checkoutPage.authCheckingEmailLabel
                  : step === 'signup'
                    ? content.checkoutPage.authSigningUpLabel
                    : step === 'forgot'
                      ? content.checkoutPage.authSendingCodeLabel
                      : content.checkoutPage.authLoggingInLabel
                : step === 'identify'
                  ? content.checkoutPage.authContinueCta
                  : step === 'signup'
                    ? content.checkoutPage.authSignupSubmitCta
                    : step === 'forgot'
                      ? content.checkoutPage.authSendResetCodeCta
                      : step === 'reset'
                        ? content.checkoutPage.authResetSubmitCta
                        : content.checkoutPage.authLoginSubmitCta}
            </span>
            {!busy ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
          </button>
        ) : null}

        {/* Subtle Bottom Switcher */}
        <div className="mt-5 flex items-center justify-between border-t border-[#f1efe9] pt-4 text-xs text-[#6e6e73]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#9a7b16]" aria-hidden="true" />
            <span>
              {step === 'signup'
                ? content.checkoutPage.authSwitchToLoginPrompt
                : content.checkoutPage.authSwitchToSignupPrompt}
            </span>
          </span>

          <button
            type="button"
            onClick={() => {
              setStep(step === 'signup' ? 'identify' : 'signup');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className="font-semibold text-[#1d1d1f] underline decoration-[#d6d3cb] underline-offset-4 hover:text-[#9a7b16]"
          >
            {step === 'signup'
              ? content.checkoutPage.authSwitchToLoginLink
              : content.checkoutPage.authSwitchToSignupLink}
          </button>
        </div>
      </div>
    </div>
  );
}
