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
      <div className="h-72 w-full max-w-4xl animate-pulse rounded-3xl border border-[#eceae4] bg-[#fbfbfd]" />
    );
  }

  if (customer) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-[#e6e3dc] bg-[#fbfbfd] p-8 shadow-xs">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#15803d]">
          {content.checkoutPage.authVerifiedLabel}
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-[#1d1d1f]">{customer.name}</h2>
        <p className="mt-1 text-sm text-[#6e6e73]">{customer.email}</p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href={safeNext}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#18181b] px-6 text-xs font-semibold text-white hover:bg-[#27272a]"
          >
            <span>{content.nav.accountLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex h-11 items-center rounded-full border border-[#d6d3cb] bg-white px-5 text-xs font-semibold text-[#1d1d1f] hover:bg-[#faf9f6]"
          >
            {content.accountPage.signOutCta}
          </button>
        </div>
      </div>
    );
  }

  return <AuthExperience defaultMode={defaultMode} onSuccess={handleSuccess} variant="page" />;
}
