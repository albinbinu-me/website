'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { GoogleCustomerAuthCard } from '@/components/auth/GoogleCustomerAuthCard';
import { content } from '@/content/site';
import type { PortalCustomer } from '@/lib/auth';
import type { FirebaseClientConfig } from '@/lib/firebase-client';

interface AuthPageClientProps {
  defaultMode: 'login' | 'signup';
  nextPath: string;
}

export function AuthPageClient({ defaultMode, nextPath }: AuthPageClientProps) {
  const router = useRouter();
  const [customer, setCustomer] = useState<PortalCustomer | null>(null);
  const [authEnabled, setAuthEnabled] = useState(false);
  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseClientConfig | null>(null);
  const [loading, setLoading] = useState(true);

  const safeNext = nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/account';

  useEffect(() => {
    let active = true;
    fetch('/api/auth/customer/me', { cache: 'no-store' })
      .then(async (res) => {
        if (!active || !res.ok) {
          return;
        }
        const json = (await res.json()) as {
          enabled?: boolean;
          firebaseConfig?: FirebaseClientConfig | null;
          customer?: PortalCustomer | null;
        };
        if (active) {
          setAuthEnabled(Boolean(json.enabled));
          setFirebaseConfig(json.firebaseConfig ?? null);
          setCustomer(json.customer ?? null);
        }
      })
      .catch(() => {
        // Ignore silent status probe error
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  function handleCustomerChange(nextCustomer: PortalCustomer | null) {
    setCustomer(nextCustomer);
    if (nextCustomer) {
      router.push(safeNext);
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <GoogleCustomerAuthCard
        customer={customer}
        authEnabled={authEnabled}
        firebaseConfig={firebaseConfig}
        loading={loading}
        defaultMode={defaultMode}
        onCustomerChange={handleCustomerChange}
      />

      {customer ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eceae4] bg-[#fbfbfd] p-5">
          <div>
            <p className="text-sm font-semibold text-[#1d1d1f]">
              {content.accountPage.ordersHeading}
            </p>
            <p className="mt-0.5 text-xs text-[#6e6e73]">{content.accountPage.subtitle}</p>
          </div>
          <Link
            href={safeNext}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1d1d1f] px-5 text-xs font-semibold text-white hover:bg-[#333336]"
          >
            <span>{content.nav.accountLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
