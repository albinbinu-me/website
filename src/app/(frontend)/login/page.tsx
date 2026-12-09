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
    <div className="bg-[#f7f4ec] py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-md text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a44a1d]">
            {content.checkoutPage.loginPageEyebrow}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1e1b16] sm:text-4xl">
            {content.checkoutPage.loginPageTitle}
          </h1>
          <p className="mt-2 text-sm text-[#6b655b]">{content.checkoutPage.loginPageSubtitle}</p>
        </div>

        <div className="mt-8">
          <AuthPageClient defaultMode="login" nextPath={next} />
        </div>
      </div>
    </div>
  );
}
