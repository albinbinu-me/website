'use client';

import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { content } from '@/content/site';

export function ContactForm() {
  const searchParams = useSearchParams();
  const initialProduct = searchParams.get('product') ?? '';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [productName, setProductName] = useState(initialProduct);
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (name.trim().length < 2) {
      setErrorMessage(content.contactPage.form.validationErrors.nameRequired);
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setErrorMessage(content.contactPage.form.validationErrors.phoneInvalid);
      return;
    }
    if (message.trim().length < 5) {
      setErrorMessage(content.contactPage.form.validationErrors.messageRequired);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, productName, message, website }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error || content.contactPage.form.validationErrors.genericError);
        return;
      }

      setSubmitted(true);
      setName('');
      setPhone('');
      setProductName('');
      setMessage('');
    } catch {
      setErrorMessage(content.contactPage.form.validationErrors.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-3xl border border-[#e8e8ed] bg-white p-7 shadow-xs sm:p-10">
      <h2 className="text-2xl font-semibold tracking-tight text-[#1d1d1f]">
        {content.contactPage.form.heading}
      </h2>
      <p className="mt-1 text-sm text-[#6e6e73]">{content.contactPage.form.subtitle}</p>

      {submitted ? (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803d]" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[#15803d]">
                {content.contactPage.form.successTitle}
              </h3>
              <p className="mt-1 text-sm text-[#1d1d1f]">
                {content.contactPage.form.successMessage}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        {/* Honeypot anti-spam field hidden from real users */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="enquiry-website">{content.contactPage.form.honeypotLabel}</label>
          <input
            id="enquiry-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div>
          <label
            htmlFor="enquiry-name"
            className="mb-1.5 block text-xs font-semibold text-[#1d1d1f]"
          >
            {content.contactPage.form.nameLabel}
          </label>
          <input
            id="enquiry-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={content.contactPage.form.namePlaceholder}
            className="h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="enquiry-phone"
            className="mb-1.5 block text-xs font-semibold text-[#1d1d1f]"
          >
            {content.contactPage.form.phoneLabel}
          </label>
          <input
            id="enquiry-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={content.contactPage.form.phonePlaceholder}
            className="h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="enquiry-product"
            className="mb-1.5 block text-xs font-semibold text-[#1d1d1f]"
          >
            {content.contactPage.form.productLabel}
          </label>
          <input
            id="enquiry-product"
            type="text"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder={content.contactPage.form.productPlaceholder}
            className="h-11 w-full rounded-xl border border-[#d2d2d7] bg-[#fbfbfd] px-3.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="enquiry-message"
            className="mb-1.5 block text-xs font-semibold text-[#1d1d1f]"
          >
            {content.contactPage.form.messageLabel}
          </label>
          <textarea
            id="enquiry-message"
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={content.contactPage.form.messagePlaceholder}
            className="w-full rounded-xl border border-[#d2d2d7] bg-[#fbfbfd] p-3.5 text-sm text-[#1d1d1f] placeholder:text-[#6e6e73] focus:border-[#1d1d1f] focus:bg-white focus:outline-none"
          />
        </div>

        {errorMessage ? <p className="text-xs font-semibold text-red-600">{errorMessage}</p> : null}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1d1d1f] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#333336]"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>
            {submitting
              ? content.contactPage.form.submittingLabel
              : content.contactPage.form.submitLabel}
          </span>
        </button>
      </form>
    </div>
  );
}
