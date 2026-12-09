'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { type ConfirmationResult } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useCustomerAuth, type AuthModalMode } from '@/components/auth/CustomerAuthProvider';
import { content } from '@/content/site';
import type { PortalCustomer } from '@/lib/auth';
import {
  confirmPhoneOtpFirebase,
  sendPhoneOtpFirebase,
  signInWithGoogleFirebase,
} from '@/lib/firebase-client';

type LoginFlowStep = 'phone_or_email' | 'otp' | 'password' | 'google_only' | 'forgot' | 'reset';

interface AuthExperienceProps {
  defaultMode?: AuthModalMode;
  onSuccess?: (customer: PortalCustomer) => void;
  onClose?: () => void;
  variant?: 'modal' | 'page';
}

const COUNTRY_PREFIX_IN = '+91';
const INITIAL_OTP_DIGITS = ['', '', '', '', '', ''];
const OTP_INPUT_INDICES = [0, 1, 2, 3, 4, 5] as const;
const STRENGTH_BARS = [1, 2, 3] as const;
const SIGNUP_GOOGLE_CTA = 'Sign up with Google';
const PHONE_OTP_WAIT_NOTE = 'Verifying OTP...';
const PASSWORD_SIGNUP_FALLBACK_NOTE =
  'Or create your account using your email & password directly.';
const OTP_VERIFIED_MOBILE_LABEL = 'Verified mobile';
const ENTER_CODE_SUB_PREFIX = 'Code sent to +91';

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

function normalizeTenDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(-10);
}

function SixDigitOtpInputs({
  digits,
  onChange,
  onEnterSubmit,
  disabled,
}: {
  digits: string[];
  onChange: (next: string[]) => void;
  onEnterSubmit: () => void;
  disabled: boolean;
}) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  function handleChange(index: number, rawValue: string) {
    const clean = rawValue.replace(/\D/g, '');
    if (clean.length > 1) {
      const merged = [...digits];
      for (let i = 0; i < 6 && i + index < 6; i += 1) {
        merged[index + i] = clean[i] ?? '';
      }
      onChange(merged);
      const nextFocus = Math.min(5, index + clean.length);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    const updated = [...digits];
    updated[index] = clean;
    onChange(updated);
    if (clean && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      onEnterSubmit();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) {
      return;
    }
    event.preventDefault();
    const updated = INITIAL_OTP_DIGITS.map((_, idx) => pasted[idx] ?? '');
    onChange(updated);
    inputRefs.current[Math.min(5, pasted.length - 1)]?.focus();
  }

  return (
    <div className="grid grid-cols-6 gap-2">
      {OTP_INPUT_INDICES.map((idx) => {
        const ariaText = `${content.checkoutPage.authOtpCodeLabel} ${idx + 1}`;
        return (
          <input
            key={idx}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            maxLength={6}
            disabled={disabled}
            aria-label={ariaText}
            value={digits[idx] ?? ''}
            onChange={(e) => handleChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onPaste={handlePaste}
            className="h-12 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] text-center text-base font-bold tabular-nums text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none disabled:opacity-50"
          />
        );
      })}
    </div>
  );
}

export function AuthExperience({
  defaultMode = 'login',
  onSuccess,
  onClose,
  variant = 'modal',
}: AuthExperienceProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const recaptchaContainerId = `mod-recaptcha-${uid}`;

  const { authEnabled, firebaseConfig, setCustomer } = useCustomerAuth();

  const [mode, setMode] = useState<'login' | 'signup'>(defaultMode);
  const [loginStep, setLoginStep] = useState<LoginFlowStep>('phone_or_email');

  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [fullName, setFullName] = useState('');
  const [firstName, setFirstName] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [otpDigits, setOtpDigits] = useState<string[]>(INITIAL_OTP_DIGITS);
  const [otpConfirmation, setOtpConfirmation] = useState<ConfirmationResult | null>(null);
  const [otpTargetTenDigits, setOtpTargetTenDigits] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);

  const [signupStep, setSignupStep] = useState<1 | 2>(1);
  const [verifiedPhoneToken, setVerifiedPhoneToken] = useState<string | null>(null);

  const [resetCode, setResetCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (resendSeconds <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setResendSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  const canUseFirebase = Boolean(authEnabled && firebaseConfig);
  const strength = getPasswordStrength(password);

  function finishAuth(signedInCustomer: PortalCustomer) {
    setCustomer(signedInCustomer);
    onSuccess?.(signedInCustomer);
  }

  function resetMessages() {
    setErrorMsg(null);
    setInfoMsg(null);
  }

  async function handleGoogleAuth() {
    if (!firebaseConfig) {
      setErrorMsg(content.checkoutPage.authUnavailableLabel);
      return;
    }
    resetMessages();
    setBusy(true);
    try {
      const idToken = await signInWithGoogleFirebase(firebaseConfig);
      const res = await fetch('/api/auth/customer/firebase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, whatsappOptIn }),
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
      const message = err instanceof Error ? err.message : content.adminPortal.common.genericError;
      if (!message.includes('Redirecting')) {
        setErrorMsg(message);
      }
    } finally {
      setBusy(false);
    }
  }

  async function triggerSendPhoneOtp(rawTenDigits: string, isSignupFlow: boolean) {
    if (!firebaseConfig) {
      setErrorMsg(content.checkoutPage.authUnavailableLabel);
      return;
    }
    const digits = normalizeTenDigits(rawTenDigits);
    if (digits.length !== 10) {
      setErrorMsg(content.checkoutPage.validationPhoneInvalid);
      return;
    }
    resetMessages();
    setBusy(true);
    try {
      const confirmation = await sendPhoneOtpFirebase(digits, recaptchaContainerId, firebaseConfig);
      setOtpConfirmation(confirmation);
      setOtpTargetTenDigits(digits);
      setOtpDigits(INITIAL_OTP_DIGITS);
      setResendSeconds(30);
      if (isSignupFlow) {
        setSignupStep(2);
      } else {
        setLoginStep('otp');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : content.adminPortal.common.genericError;
      if (msg.includes('Blaze billing') || msg.includes('disabled in Firebase')) {
        setErrorMsg(
          'SMS OTP requires Firebase Blaze billing. Sign in instantly with Google or Email & Password below.',
        );
        if (!isSignupFlow) {
          setLoginStep('password');
        }
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyLoginOtp() {
    if (!otpConfirmation) {
      return;
    }
    const code = otpDigits.join('');
    if (code.length !== 6) {
      setErrorMsg('Please enter all 6 digits from your SMS.');
      return;
    }
    resetMessages();
    setBusy(true);
    try {
      const idToken = await confirmPhoneOtpFirebase(otpConfirmation, code);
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

  async function handleIdentifyContinue() {
    const raw = (variant === 'page' ? identifier : phoneInput || email).trim();
    if (!raw) {
      setErrorMsg('Enter your 10-digit mobile number or email address.');
      return;
    }

    const cleanedDigits = normalizeTenDigits(raw);
    const looksPhoneOnly = !raw.includes('@') && cleanedDigits.length === 10;
    if (looksPhoneOnly && canUseFirebase) {
      setPhoneInput(cleanedDigits);
      await triggerSendPhoneOtp(cleanedDigits, false);
      return;
    }

    resetMessages();
    setBusy(true);
    try {
      const res = await fetch('/api/auth/customer/identify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: raw }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        exists?: boolean;
        mode?: 'email' | 'phone';
        provider?: 'password' | 'google' | 'phone' | null;
        firstName?: string | null;
        email?: string;
        phoneDigits?: string;
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(json.error || content.adminPortal.common.genericError);
        return;
      }

      if (json.mode === 'phone') {
        if (canUseFirebase && json.phoneDigits) {
          setPhoneInput(json.phoneDigits);
          await triggerSendPhoneOtp(json.phoneDigits, false);
          return;
        }
        setErrorMsg(content.checkoutPage.authUnavailableLabel);
        return;
      }

      const resolvedEmail = json.email || raw.toLowerCase();
      setEmail(resolvedEmail);

      if (!json.exists) {
        setMode('signup');
        setSignupStep(1);
        setInfoMsg('No account found for this email yet — create one in seconds below.');
        return;
      }

      setFirstName(json.firstName ?? null);
      if (json.provider === 'google') {
        setLoginStep('google_only');
      } else {
        setLoginStep('password');
      }
    } catch {
      setErrorMsg(content.adminPortal.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  async function handlePasswordLogin() {
    const targetIdentifier = (email || identifier).trim();
    if (!targetIdentifier) {
      setErrorMsg('Please enter your email or mobile number.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }
    resetMessages();
    setBusy(true);
    try {
      const res = await fetch('/api/auth/customer/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: targetIdentifier, password }),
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

  async function handleSignupStepVerifyOtp() {
    if (!otpConfirmation) {
      return;
    }
    const code = otpDigits.join('');
    if (code.length !== 6) {
      setErrorMsg('Please enter all 6 digits from your SMS.');
      return;
    }
    resetMessages();
    setBusy(true);
    try {
      const idToken = await confirmPhoneOtpFirebase(otpConfirmation, code);
      setVerifiedPhoneToken(idToken);
      const res = await fetch('/api/auth/customer/firebase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken,
          name: fullName.trim() || undefined,
          email: email.trim() || undefined,
          password: password.length >= 8 ? password : undefined,
          whatsappOptIn,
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
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : content.adminPortal.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  async function handleSignupSubmit() {
    if (!termsAccepted) {
      setErrorMsg(content.checkoutPage.authTermsRequiredError);
      return;
    }
    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    const cleanTenDigits = normalizeTenDigits(phoneInput);

    if (signupStep === 2 && otpConfirmation && !verifiedPhoneToken) {
      await handleSignupStepVerifyOtp();
      return;
    }

    if (canUseFirebase && cleanTenDigits.length === 10 && !email.trim()) {
      await triggerSendPhoneOtp(cleanTenDigits, true);
      return;
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (cleanTenDigits.length !== 10) {
      setErrorMsg(content.checkoutPage.validationPhoneInvalid);
      return;
    }

    if (password.length < 8) {
      setErrorMsg('Please choose a password of at least 8 characters.');
      return;
    }

    resetMessages();
    setBusy(true);
    try {
      const res = await fetch('/api/auth/customer/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fullName.trim(),
          email: email.trim(),
          phone: cleanTenDigits.length === 10 ? `+91${cleanTenDigits}` : phoneInput.trim(),
          password,
          whatsappOptIn,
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
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.includes('@')) {
      setErrorMsg('Please enter your account email address first.');
      return;
    }
    resetMessages();
    setBusy(true);
    try {
      const res = await fetch('/api/auth/customer/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setErrorMsg(json.error || content.adminPortal.common.genericError);
        return;
      }
      setLoginStep('reset');
      setInfoMsg(content.checkoutPage.authResetSuccessHint);
    } catch {
      setErrorMsg(content.adminPortal.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  async function handleResetSubmit() {
    resetMessages();
    setBusy(true);
    try {
      const res = await fetch('/api/auth/customer/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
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

  function handleEnter(callback: () => void) {
    return (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        callback();
      }
    };
  }

  const otpTargetDisplay = `${ENTER_CODE_SUB_PREFIX} ${otpTargetTenDigits}`;
  const resendCooldownLabel =
    resendSeconds > 0
      ? `${content.checkoutPage.authResendCodeLabel} (${resendSeconds}s)`
      : content.checkoutPage.authResendCodeLabel;
  const welcomeBackHeadline = firstName
    ? `${content.checkoutPage.authWelcomeBackPrefix} ${firstName}`
    : content.checkoutPage.authLoginTab;

  const googleButton = canUseFirebase ? (
    <button
      type="button"
      disabled={busy}
      onClick={handleGoogleAuth}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-[#eae5d9] bg-white px-5 text-sm font-semibold text-[#1e1b16] transition-colors hover:bg-[#f7f4ec] disabled:opacity-50"
    >
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
        />
      </svg>
      <span>{mode === 'signup' ? SIGNUP_GOOGLE_CTA : content.checkoutPage.authButtonLabel}</span>
    </button>
  ) : null;

  const dividerRow = canUseFirebase ? (
    <div className="relative my-4 flex items-center justify-center">
      <div className="h-px w-full bg-[#eae5d9]" />
      <span className="bg-white px-3 text-[11px] font-semibold uppercase tracking-widest text-[#6b655b]">
        {content.checkoutPage.authDividerLabel}
      </span>
    </div>
  ) : null;

  const loginContent = (
    <div className="space-y-4">
      {loginStep === 'phone_or_email' ? (
        <>
          {variant === 'page' ? googleButton : null}
          {variant === 'page' ? dividerRow : null}

          {variant === 'page' ? (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor={`${uid}-identifier`}
                  className="mb-1.5 block text-xs font-semibold text-[#1e1b16]"
                >
                  {content.checkoutPage.authMobileOrEmailLabel}
                </label>
                <input
                  id={`${uid}-identifier`}
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  onKeyDown={handleEnter(() => void handleIdentifyContinue())}
                  placeholder={content.checkoutPage.authMobileOrEmailPlaceholder}
                  className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleIdentifyContinue()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#a44a1d] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#8d3e17] disabled:opacity-50"
              >
                <span>
                  {busy
                    ? content.checkoutPage.authCheckingEmailLabel
                    : content.checkoutPage.authContinueCta}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <p className="text-center text-[11px] leading-relaxed text-[#6b655b]">
                {content.checkoutPage.loginOtpNote}
              </p>

              <div className="border-t border-[#eae5d9] pt-3 text-center">
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    setLoginStep('password');
                  }}
                  className="text-xs font-semibold text-[#1e1b16] hover:text-[#a44a1d] hover:underline"
                >
                  {content.checkoutPage.authLoginWithPasswordLink}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {googleButton}
              {dividerRow}

              <div>
                <label
                  htmlFor={`${uid}-modal-phone`}
                  className="mb-1.5 block text-xs font-semibold text-[#1e1b16]"
                >
                  {content.checkoutPage.authMobileLabel}
                </label>
                <div className="flex h-11 overflow-hidden rounded-xl border border-[#eae5d9] bg-[#f7f4ec] focus-within:border-[#a44a1d] focus-within:bg-white">
                  <span className="inline-flex items-center border-r border-[#eae5d9] bg-[#efe9db] px-3.5 text-xs font-semibold text-[#1e1b16]">
                    {COUNTRY_PREFIX_IN}
                  </span>
                  <input
                    id={`${uid}-modal-phone`}
                    type="tel"
                    inputMode="numeric"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    onKeyDown={handleEnter(() => void triggerSendPhoneOtp(phoneInput, false))}
                    placeholder={content.checkoutPage.authPhonePlaceholder}
                    className="h-full flex-1 bg-transparent px-3.5 text-sm text-[#1e1b16] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void triggerSendPhoneOtp(phoneInput, false)}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#a44a1d] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#8d3e17] disabled:opacity-50"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>
                  {busy
                    ? content.checkoutPage.authSendingOtpLabel
                    : content.checkoutPage.authSendOtpCta}
                </span>
              </button>

              <div className="border-t border-[#eae5d9] pt-3 text-center">
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    setLoginStep('password');
                  }}
                  className="text-xs font-semibold text-[#1e1b16] hover:text-[#a44a1d] hover:underline"
                >
                  {content.checkoutPage.authLoginWithPasswordLink}
                </button>
              </div>
            </div>
          )}
        </>
      ) : null}

      {loginStep === 'otp' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-[#1e1b16]">{otpTargetDisplay}</span>
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setLoginStep('phone_or_email');
              }}
              className="font-semibold text-[#a44a1d] hover:underline"
            >
              {content.checkoutPage.authChangeEmailLabel}
            </button>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-[#1e1b16]">
              {content.checkoutPage.authOtpCodeLabel}
            </p>
            <SixDigitOtpInputs
              digits={otpDigits}
              onChange={setOtpDigits}
              onEnterSubmit={() => void handleVerifyLoginOtp()}
              disabled={busy}
            />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleVerifyLoginOtp()}
            className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#a44a1d] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#8d3e17] disabled:opacity-50"
          >
            {busy ? PHONE_OTP_WAIT_NOTE : content.checkoutPage.authVerifyOtpCta}
          </button>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              disabled={resendSeconds > 0 || busy}
              onClick={() => void triggerSendPhoneOtp(otpTargetTenDigits, false)}
              className="font-semibold text-[#a44a1d] hover:underline disabled:text-[#6b655b] disabled:no-underline"
            >
              {resendCooldownLabel}
            </button>
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setLoginStep('password');
              }}
              className="font-semibold text-[#6b655b] hover:text-[#1e1b16]"
            >
              {content.checkoutPage.authLoginWithPasswordLink}
            </button>
          </div>
        </div>
      ) : null}

      {loginStep === 'password' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-semibold text-[#1e1b16]">
              {welcomeBackHeadline}
            </h3>
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setLoginStep('phone_or_email');
              }}
              className="text-xs font-semibold text-[#a44a1d] hover:underline"
            >
              {content.checkoutPage.authUseOtpLink}
            </button>
          </div>

          <div>
            <label
              htmlFor={`${uid}-pw-email`}
              className="mb-1.5 block text-xs font-semibold text-[#1e1b16]"
            >
              {content.checkoutPage.authMobileOrEmailLabel}
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b655b]"
                aria-hidden="true"
              />
              <input
                id={`${uid}-pw-email`}
                type="text"
                value={email || identifier}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setIdentifier(e.target.value);
                }}
                placeholder={content.checkoutPage.authMobileOrEmailPlaceholder}
                className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] pl-10 pr-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor={`${uid}-pw-pass`} className="text-xs font-semibold text-[#1e1b16]">
                {content.checkoutPage.authPasswordLabel}
              </label>
              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setLoginStep('forgot');
                }}
                className="text-xs font-semibold text-[#a44a1d] hover:underline"
              >
                {content.checkoutPage.authForgotPasswordCta}
              </button>
            </div>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b655b]"
                aria-hidden="true"
              />
              <input
                id={`${uid}-pw-pass`}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={handleEnter(() => void handlePasswordLogin())}
                placeholder={content.checkoutPage.authPasswordPlaceholder}
                className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] pl-10 pr-10 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b655b] hover:text-[#1e1b16]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handlePasswordLogin()}
            className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#1e1b16] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#a44a1d] disabled:opacity-50"
          >
            {busy
              ? content.checkoutPage.authLoggingInLabel
              : content.checkoutPage.authLoginSubmitCta}
          </button>
        </div>
      ) : null}

      {loginStep === 'google_only' ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#eae5d9] bg-[#f7f4ec] p-4 text-xs text-[#6b655b]">
            <p className="font-semibold text-[#1e1b16]">{welcomeBackHeadline}</p>
            <p className="mt-1">{content.checkoutPage.authGoogleLinkedHint}</p>
          </div>
          {googleButton}
          <button
            type="button"
            onClick={() => {
              resetMessages();
              setLoginStep('phone_or_email');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6b655b] hover:text-[#1e1b16]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{content.checkoutPage.authChangeEmailLabel}</span>
          </button>
        </div>
      ) : null}

      {loginStep === 'forgot' || loginStep === 'reset' ? (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => {
              resetMessages();
              setLoginStep('password');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6b655b] hover:text-[#1e1b16]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{content.checkoutPage.authLoginTab}</span>
          </button>

          <div>
            <label
              htmlFor={`${uid}-reset-email`}
              className="mb-1 block text-xs font-semibold text-[#1e1b16]"
            >
              {content.checkoutPage.authEmailLabel}
            </label>
            <input
              id={`${uid}-reset-email`}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={content.checkoutPage.authEmailPlaceholder}
              className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
            />
          </div>

          {loginStep === 'forgot' ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSendResetCode()}
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#1e1b16] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#a44a1d] disabled:opacity-50"
            >
              {busy
                ? content.checkoutPage.authSendingCodeLabel
                : content.checkoutPage.authSendResetCodeCta}
            </button>
          ) : (
            <>
              <div>
                <label
                  htmlFor={`${uid}-reset-code`}
                  className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                >
                  {content.checkoutPage.authResetCodeLabel}
                </label>
                <input
                  id={`${uid}-reset-code`}
                  type="text"
                  maxLength={6}
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder={content.checkoutPage.authResetCodePlaceholder}
                  className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor={`${uid}-reset-pw`}
                  className="mb-1 block text-xs font-semibold text-[#1e1b16]"
                >
                  {content.checkoutPage.authNewPasswordLabel}
                </label>
                <input
                  id={`${uid}-reset-pw`}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={content.checkoutPage.authCreatePasswordPlaceholder}
                  className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleResetSubmit()}
                className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#a44a1d] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#8d3e17] disabled:opacity-50"
              >
                {content.checkoutPage.authResetSubmitCta}
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );

  const signupContent = (
    <div className="space-y-4">
      {/* Page 13 2-Step Progress Indicator */}
      <div className="flex items-center gap-3 border-b border-[#eae5d9] pb-3 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setSignupStep(1)}
          className={`rounded-full px-3 py-1 transition-colors ${
            signupStep === 1 ? 'bg-[#1e1b16] text-white' : 'bg-[#efe9db] text-[#343d32]'
          }`}
        >
          {content.checkoutPage.signupStep1Label}
        </button>
        <span
          className={`rounded-full px-3 py-1 transition-colors ${
            signupStep === 2 ? 'bg-[#a44a1d] text-white' : 'bg-[#f7f4ec] text-[#6b655b]'
          }`}
        >
          {content.checkoutPage.signupStep2Label}
        </span>
      </div>

      {signupStep === 1 ? (
        <>
          {googleButton}
          {dividerRow}

          <div>
            <label
              htmlFor={`${uid}-su-name`}
              className="mb-1 block text-xs font-semibold text-[#1e1b16]"
            >
              {content.checkoutPage.authFullNameLabel}
            </label>
            <input
              id={`${uid}-su-name`}
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={content.checkoutPage.authFullNamePlaceholder}
              className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor={`${uid}-su-email`}
              className="mb-1 block text-xs font-semibold text-[#1e1b16]"
            >
              {content.checkoutPage.authEmailLabel}
            </label>
            <input
              id={`${uid}-su-email`}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={content.checkoutPage.authEmailPlaceholder}
              className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor={`${uid}-su-phone`}
              className="mb-1 block text-xs font-semibold text-[#1e1b16]"
            >
              {content.checkoutPage.authPhoneLabel}
            </label>
            <div className="flex gap-2">
              <div className="flex h-11 flex-1 overflow-hidden rounded-xl border border-[#eae5d9] bg-[#f7f4ec] focus-within:border-[#a44a1d] focus-within:bg-white">
                <span className="inline-flex items-center border-r border-[#eae5d9] bg-[#efe9db] px-3 text-xs font-semibold text-[#1e1b16]">
                  {COUNTRY_PREFIX_IN}
                </span>
                <input
                  id={`${uid}-su-phone`}
                  type="tel"
                  inputMode="numeric"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder={content.checkoutPage.authPhonePlaceholder}
                  className="h-full flex-1 bg-transparent px-3 text-sm text-[#1e1b16] focus:outline-none"
                />
              </div>
              {canUseFirebase ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void triggerSendPhoneOtp(phoneInput, true)}
                  className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-[#1e1b16] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#343d32] disabled:opacity-50"
                >
                  {content.checkoutPage.authSendOtpCta}
                </button>
              ) : null}
            </div>
            <p className="mt-1 text-[11px] text-[#6b655b]">{PASSWORD_SIGNUP_FALLBACK_NOTE}</p>
          </div>

          <div>
            <label
              htmlFor={`${uid}-su-pw`}
              className="mb-1 block text-xs font-semibold text-[#1e1b16]"
            >
              {content.checkoutPage.authPasswordLabel}
            </label>
            <div className="relative">
              <input
                id={`${uid}-su-pw`}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={content.checkoutPage.authCreatePasswordPlaceholder}
                className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 pr-10 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b655b] hover:text-[#1e1b16]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {strength.score > 0 ? (
              <div className="mt-1.5 flex items-center gap-2">
                <div className="flex flex-1 gap-1">
                  {STRENGTH_BARS.map((lvl) => (
                    <span
                      key={lvl}
                      className={`h-1 flex-1 rounded-full ${
                        lvl <= strength.score
                          ? strength.score === 3
                            ? 'bg-[#343d32]'
                            : 'bg-[#a44a1d]'
                          : 'bg-[#eae5d9]'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-medium text-[#6b655b]">{strength.label}</span>
              </div>
            ) : null}
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#1e1b16]">
              <input
                type="checkbox"
                checked={whatsappOptIn}
                onChange={(e) => setWhatsappOptIn(e.target.checked)}
                className="h-4 w-4 accent-[#a44a1d]"
              />
              <span>{content.checkoutPage.authWhatsappOptInLabel}</span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#6b655b]">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#a44a1d]"
              />
              <span>{content.checkoutPage.authTermsLabel}</span>
            </label>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSignupSubmit()}
            className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#a44a1d] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#8d3e17] disabled:opacity-50"
          >
            {busy
              ? content.checkoutPage.authSigningUpLabel
              : content.checkoutPage.authSignupSubmitCta}
          </button>
        </>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#343d32]/20 bg-[#f1ecdf] p-3.5 text-xs text-[#1e1b16]">
            <p className="font-semibold text-[#343d32]">{OTP_VERIFIED_MOBILE_LABEL}</p>
            <p className="mt-0.5 text-[#6b655b]">{otpTargetDisplay}</p>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-[#1e1b16]">
              {content.checkoutPage.authOtpCodeLabel}
            </p>
            <SixDigitOtpInputs
              digits={otpDigits}
              onChange={setOtpDigits}
              onEnterSubmit={() => void handleSignupStepVerifyOtp()}
              disabled={busy}
            />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSignupStepVerifyOtp()}
            className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#a44a1d] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#8d3e17] disabled:opacity-50"
          >
            {busy ? content.checkoutPage.authSigningUpLabel : content.checkoutPage.authVerifyOtpCta}
          </button>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              disabled={resendSeconds > 0 || busy}
              onClick={() => void triggerSendPhoneOtp(otpTargetTenDigits, true)}
              className="font-semibold text-[#a44a1d] hover:underline disabled:text-[#6b655b] disabled:no-underline"
            >
              {resendCooldownLabel}
            </button>
            <button
              type="button"
              onClick={() => setSignupStep(1)}
              className="font-semibold text-[#6b655b] hover:text-[#1e1b16]"
            >
              {content.checkoutPage.editLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const formBody = (
    <div className="relative flex flex-col justify-between bg-white p-6 sm:p-8">
      {/* Hidden invisible reCAPTCHA container for Firebase Phone Auth */}
      <div id={recaptchaContainerId} />

      <div>
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#eae5d9] pb-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setMode('login');
                setLoginStep('phone_or_email');
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-[#1e1b16] text-white'
                  : 'text-[#6b655b] hover:bg-[#f7f4ec] hover:text-[#1e1b16]'
              }`}
            >
              {content.checkoutPage.authLoginTab}
            </button>
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setMode('signup');
                setSignupStep(1);
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-[#1e1b16] text-white'
                  : 'text-[#6b655b] hover:bg-[#f7f4ec] hover:text-[#1e1b16]'
              }`}
            >
              {content.checkoutPage.authSignupTab}
            </button>
          </div>

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label={content.checkoutPage.authCloseLabel}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#eae5d9] text-[#1e1b16] hover:bg-[#f1ecdf]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {errorMsg ? (
          <p className="mb-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {errorMsg}
          </p>
        ) : null}
        {infoMsg ? (
          <p className="mb-4 rounded-xl bg-[#f1ecdf] px-3.5 py-2.5 text-xs font-medium text-[#343d32]">
            {infoMsg}
          </p>
        ) : null}

        {mode === 'login' ? loginContent : signupContent}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#eae5d9] pt-4 text-xs text-[#6b655b]">
        <span>
          {mode === 'login'
            ? content.checkoutPage.authSwitchToSignupPrompt
            : content.checkoutPage.authSwitchToLoginPrompt}{' '}
          <button
            type="button"
            onClick={() => {
              resetMessages();
              setMode((prev) => (prev === 'login' ? 'signup' : 'login'));
              setLoginStep('phone_or_email');
              setSignupStep(1);
            }}
            className="font-semibold text-[#a44a1d] hover:underline"
          >
            {mode === 'login'
              ? content.checkoutPage.authSwitchToSignupLink
              : content.checkoutPage.authSwitchToLoginLink}
          </button>
        </span>

        <Link href="/help" className="text-[11px] font-medium hover:text-[#1e1b16] hover:underline">
          {content.helpPage.cards[2].title}
        </Link>
      </div>
    </div>
  );

  if (variant === 'page') {
    return (
      <div className="mx-auto max-w-md overflow-hidden rounded-3xl border border-[#eae5d9] bg-white shadow-sm">
        {formBody}
      </div>
    );
  }

  return (
    <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl border border-[#eae5d9] bg-[#f7f4ec] shadow-2xl md:grid-cols-12">
      {/* Page 7 Deep Olive Split Panel */}
      <div className="flex flex-col justify-between bg-[#343d32] p-7 text-white md:col-span-5 md:p-8">
        <div>
          <div className="inline-flex items-center gap-2.5 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur-xs">
            <span className="relative h-5 w-5 overflow-hidden rounded-sm bg-white p-0.5">
              <Image
                src={content.brand.logoPath}
                alt={content.brand.logoAlt}
                fill
                sizes="20px"
                className="object-contain"
              />
            </span>
            <span className="text-xs font-semibold tracking-wide text-white">
              {content.brand.name}
            </span>
          </div>

          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f1ecdf]/80">
            {content.checkoutPage.authBrandEyebrow}
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-white">
            {content.checkoutPage.authBrandTitle}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/80">
            {content.checkoutPage.authBrandSubtitle}
          </p>
        </div>

        <ul className="mt-8 space-y-2.5 border-t border-white/15 pt-6 text-xs text-white/90">
          {content.checkoutPage.authPerks.map((perk) => (
            <li key={perk} className="flex items-center gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#a44a1d] text-white">
                <Check className="h-3 w-3" aria-hidden="true" />
              </span>
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex items-center gap-2 text-[11px] text-white/70">
          <ShieldCheck className="h-4 w-4 text-[#f1ecdf]" aria-hidden="true" />
          <span>{content.checkoutPage.authVerifiedLabel}</span>
        </div>
      </div>

      <div className="md:col-span-7">{formBody}</div>
    </div>
  );
}
