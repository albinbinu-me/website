import type { Metadata } from 'next';
import { AccountClient } from '@/components/account/AccountClient';
import { content } from '@/content/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: content.accountPage.title,
  description: content.accountPage.subtitle,
};

export default function AccountPage() {
  return (
    <div className="bg-[#f7f4ec] py-10 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a44a1d]">
          {content.accountPage.eyebrow}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1e1b16] sm:text-4xl">
          {content.accountPage.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#6b655b]">{content.accountPage.subtitle}</p>

        <div className="mt-8">
          <AccountClient />
        </div>
      </div>
    </div>
  );
}
