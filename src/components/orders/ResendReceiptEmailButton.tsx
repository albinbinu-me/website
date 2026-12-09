'use client';

import { useEffect, useState } from 'react';
import { Check, Mail, RefreshCw } from 'lucide-react';

interface ResendReceiptEmailButtonProps {
  orderNumber: string;
  orderToken: string;
  initialEmail: string;
}

const RESEND_CTA = 'Resend Receipt Email';
const SENDING_CTA = 'Sending Email...';
const SENT_LABEL_PREFIX = 'Sent to';
const EMAIL_PLACEHOLDER = 'Enter your email for receipt';

export function ResendReceiptEmailButton({
  orderNumber,
  orderToken,
  initialEmail,
}: ResendReceiptEmailButtonProps) {
  const [emailInput, setEmailInput] = useState(initialEmail);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function handleResend() {
    const cleanEmail = emailInput.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setIsError(true);
      setStatusMessage('Please enter a valid email address first.');
      return;
    }

    setSending(true);
    setStatusMessage('');
    setIsError(false);

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/resend-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: orderToken,
          email: cleanEmail,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        recipientEmail?: string;
        error?: string;
      };

      if (!res.ok || !json.ok) {
        setIsError(true);
        setStatusMessage(json.error || 'Could not send email receipt right now.');
        return;
      }

      setIsError(false);
      setStatusMessage(`${SENT_LABEL_PREFIX} ${json.recipientEmail || cleanEmail}`);
      setCooldown(45);
    } catch {
      setIsError(true);
      setStatusMessage('Network error while resending email receipt.');
    } finally {
      setSending(false);
    }
  }

  const btnText = sending
    ? SENDING_CTA
    : cooldown > 0
      ? `${RESEND_CTA} (${cooldown}s)`
      : RESEND_CTA;

  return (
    <div className="mt-4 space-y-2.5 print:hidden">
      <div className="flex flex-wrap items-center gap-2.5">
        {!initialEmail ? (
          <input
            type="email"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder={EMAIL_PLACEHOLDER}
            aria-label={EMAIL_PLACEHOLDER}
            className="h-11 min-w-[220px] flex-1 rounded-full border border-[#eae5d9] bg-[#f7f4ec] px-4 text-xs text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
          />
        ) : null}

        <button
          type="button"
          disabled={sending || cooldown > 0}
          onClick={() => void handleResend()}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#a44a1d] bg-white px-5 text-xs font-semibold text-[#a44a1d] transition-colors hover:bg-[#faf5ec] disabled:cursor-not-allowed disabled:opacity-55"
        >
          {sending ? (
            <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Mail className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{btnText}</span>
        </button>
      </div>

      {statusMessage ? (
        <p
          className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
            isError ? 'bg-red-50 text-red-700' : 'bg-[#f1ecdf] text-[#343d32]'
          }`}
        >
          {!isError ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
          <span>{statusMessage}</span>
        </p>
      ) : null}
    </div>
  );
}
