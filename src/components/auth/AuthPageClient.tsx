'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { AuthExperience } from '@/components/auth/AuthExperience';
import { useCustomerAuth } from '@/components/auth/CustomerAuthProvider';
import { content } from '@/content/site';

interface AuthPageClientProps {
  defaultMode: 'login' | 'signup';
  nextPath: string;
}

export function AuthPageClient({ defaultMode, nextPath }: AuthPageClientProps) {
  const router = useRouter();
  const { customer, loading, logout } = useCustomerAuth();

  const safeNext = nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/account';

  function handleSuccess() {
    router.push(safeNext);
    router.refresh();
  }

  if (loading) {
    return (
      <div className="mx-auto h-80 w-full max-w-md animate-pulse rounded-3xl border border-[#eae5d9] bg-white" />
    );
  }

  if (customer) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-[#eae5d9] bg-white p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#343d32]">
          {content.checkoutPage.authVerifiedLabel}
        </p>
        <h2 className="mt-2 font-serif text-2xl font-semibold text-[#1e1b16]">{customer.name}</h2>
        <p className="mt-1 text-sm text-[#6b655b]">{customer.phone || customer.email}</p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href={safeNext}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#a44a1d] px-6 text-xs font-semibold text-white hover:bg-[#8d3e17]"
          >
            <span>{content.nav.accountLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex h-11 items-center rounded-full border border-[#eae5d9] bg-[#f7f4ec] px-5 text-xs font-semibold text-[#1e1b16] hover:bg-[#efe9db]"
          >
            {content.accountPage.signOutCta}
          </button>
        </div>
      </div>
    );
  }

  return <AuthExperience defaultMode={defaultMode} onSuccess={handleSuccess} variant="page" />;
}
