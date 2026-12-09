import type { Metadata } from 'next';
import { CheckoutClient } from '@/components/checkout/CheckoutClient';
import { content } from '@/content/site';

export const metadata: Metadata = {
  title: content.checkoutPage.title,
  description: content.checkoutPage.subtitle,
};

export default function CheckoutPage() {
  return (
    <div className="bg-[#f7f4ec] py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a44a1d]">
            {content.checkoutPage.eyebrow}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-[#1e1b16] sm:text-4xl">
            {content.checkoutPage.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#6b655b]">{content.checkoutPage.subtitle}</p>
        </div>

        <CheckoutClient />
      </div>
    </div>
  );
}
