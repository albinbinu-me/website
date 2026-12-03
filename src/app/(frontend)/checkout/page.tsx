import type { Metadata } from 'next';
import { CheckoutClient } from '@/components/checkout/CheckoutClient';
import { content } from '@/content/site';

export const metadata: Metadata = {
  title: content.checkoutPage.title,
  description: content.checkoutPage.subtitle,
};

export default function CheckoutPage() {
  return (
    <div className="bg-white py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
            {content.checkoutPage.eyebrow}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl">
            {content.checkoutPage.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#6e6e73]">{content.checkoutPage.subtitle}</p>
        </div>

        <CheckoutClient />
      </div>
    </div>
  );
}
