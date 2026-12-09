import type { Metadata } from 'next';
import { AuthPageClient } from '@/components/auth/AuthPageClient';
import { content } from '@/content/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: content.checkoutPage.authLoginTab,
  description: content.checkoutPage.loginPageSubtitle,
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next = '/account' } = await searchParams;

  return (
    <div className="bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
          {content.accountPage.eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d1d1f]">
          {content.checkoutPage.loginPageTitle}
        </h1>
        <p className="mt-2 text-sm text-[#6e6e73]">{content.checkoutPage.loginPageSubtitle}</p>

        <div className="mt-8">
          <AuthPageClient defaultMode="login" nextPath={next} />
        </div>
      </div>
    </div>
  );
}
