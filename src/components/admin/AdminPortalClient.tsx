'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Lock, LogOut, RefreshCw, Shield } from 'lucide-react';
import {
  AdminBrandsTab,
  AdminCategoriesTab,
  AdminOffersTab,
} from '@/components/admin/AdminCatalogTabs';
import {
  AdminEnquiriesTab,
  AdminSecurityTab,
  AdminShowroomTab,
  AdminUsersTab,
} from '@/components/admin/AdminOperationsTabs';
import { AdminProductsTab } from '@/components/admin/AdminProductsTab';
import type { OverviewPayload, PortalUserDto } from '@/components/admin/admin-types';
import { content } from '@/content/site';

type PortalTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'brands'
  | 'offers'
  | 'showroom'
  | 'enquiries'
  | 'users'
  | 'security';

export function AdminPortalClient({ initialUser }: { initialUser: PortalUserDto | null }) {
  const [user, setUser] = useState<PortalUserDto | null>(initialUser);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      if (res.status === 401) {
        setUser(null);
        setOverview(null);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as OverviewPayload;
        setUser(data.user);
        setOverview(data);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      return;
    }
    let active = true;
    fetch('/api/admin/overview', { cache: 'no-store' })
      .then(async (res) => {
        if (!active) {
          return;
        }
        if (res.status === 401) {
          setUser(null);
          setOverview(null);
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as OverviewPayload;
          if (active) {
            setOverview(data);
          }
        }
      })
      .catch(() => {
        // Ignore network errors on initial background load
      });
    return () => {
      active = false;
    };
  }, [user]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { user?: PortalUserDto; error?: string };
      if (!res.ok || !data.user) {
        setLoginError(data.error || content.adminPortal.login.errorFallback);
      } else {
        setPassword('');
        setUser(data.user);
      }
    } catch {
      setLoginError(content.adminPortal.login.errorFallback);
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    setUser(null);
    setOverview(null);
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#e8e8ed] bg-white p-8 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-[#111113] p-1.5">
              <Image
                src={content.brand.logoPath}
                alt={content.brand.logoAlt}
                width={48}
                height={48}
                className="h-full w-full object-contain"
              />
            </span>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#1d1d1f]">
              {content.adminPortal.title}
            </h1>
            <p className="mt-1 text-sm text-[#6e6e73]">{content.adminPortal.login.description}</p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3 py-1 text-[11px] font-medium text-[#15803d]">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{content.adminPortal.securityBadge}</span>
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.login.emailLabel}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={content.adminPortal.login.emailPlaceholder}
                className="h-11 w-full rounded-xl border border-[#d2d2d7] px-3.5 text-sm focus:border-[#1d1d1f] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
                {content.adminPortal.login.passwordLabel}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={content.adminPortal.login.passwordPlaceholder}
                className="h-11 w-full rounded-xl border border-[#d2d2d7] px-3.5 text-sm focus:border-[#1d1d1f] focus:outline-none"
              />
            </div>

            {loginError ? <p className="text-xs font-medium text-red-600">{loginError}</p> : null}

            <button
              type="submit"
              disabled={loggingIn}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1d1d1f] text-sm font-semibold text-white transition-colors hover:bg-[#333336]"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>
                {loggingIn
                  ? content.adminPortal.login.signingInLabel
                  : content.adminPortal.login.submitLabel}
              </span>
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link href="/" className="text-xs font-medium text-[#6e6e73] hover:text-[#1d1d1f]">
              {content.adminPortal.viewStorefrontLabel}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: PortalTab; label: string }> = [
    { id: 'overview', label: content.adminPortal.tabs.overview },
    { id: 'products', label: content.adminPortal.tabs.products },
    { id: 'categories', label: content.adminPortal.tabs.categories },
    { id: 'brands', label: content.adminPortal.tabs.brands },
    { id: 'offers', label: content.adminPortal.tabs.offers },
    { id: 'showroom', label: content.adminPortal.tabs.showroom },
    { id: 'enquiries', label: content.adminPortal.tabs.enquiries },
    ...(user.role === 'admin'
      ? [{ id: 'users' as const, label: content.adminPortal.tabs.users }]
      : []),
    { id: 'security', label: content.adminPortal.tabs.security },
  ];

  const now = new Date();
  const activeOffersCount =
    overview?.offers.filter((o) => new Date(o.start_date) <= now && new Date(o.end_date) >= now)
      .length ?? 0;
  const inStockCount = overview?.products.filter((p) => p.status === 'available').length ?? 0;
  const newEnquiriesCount = overview?.enquiries.filter((e) => e.status === 'new').length ?? 0;
  const userSummaryLabel = `${user.name} (${user.role})`;

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <header className="sticky top-0 z-30 border-b border-[#d2d2d7] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-[#111113] p-1">
              <Image
                src={content.brand.logoPath}
                alt={content.brand.logoAlt}
                width={34}
                height={34}
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <h1 className="text-base font-semibold text-[#1d1d1f]">
                {content.adminPortal.title}
              </h1>
              <p className="text-xs text-[#6e6e73]">{userSummaryLabel}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#d2d2d7] bg-white px-3.5 text-xs font-semibold text-[#1d1d1f]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{content.adminPortal.common.refresh}</span>
            </button>
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-full border border-[#d2d2d7] bg-white px-3.5 text-xs font-semibold text-[#1d1d1f]"
            >
              {content.adminPortal.viewStorefrontLabel}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 text-xs font-semibold text-white"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{content.adminPortal.logoutLabel}</span>
            </button>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 pb-3 sm:px-6 lg:px-8">
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  selected
                    ? 'bg-[#1d1d1f] text-white'
                    : 'bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {loadingData && !overview ? (
          <p className="text-sm text-[#6e6e73]">{content.adminPortal.common.loading}</p>
        ) : null}

        {overview && activeTab === 'overview' ? (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-[#1d1d1f]">
              {content.adminPortal.overview.heading}
            </h2>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              <div className="rounded-2xl border border-[#e8e8ed] bg-white p-5">
                <p className="text-xs font-medium text-[#6e6e73]">
                  {content.adminPortal.overview.totalProducts}
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#1d1d1f]">
                  {overview.products.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#e8e8ed] bg-white p-5">
                <p className="text-xs font-medium text-[#6e6e73]">
                  {content.adminPortal.overview.inStockProducts}
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#15803d]">{inStockCount}</p>
              </div>
              <div className="rounded-2xl border border-[#e8e8ed] bg-white p-5">
                <p className="text-xs font-medium text-[#6e6e73]">
                  {content.adminPortal.overview.activeOffers}
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#1d1d1f]">{activeOffersCount}</p>
              </div>
              <div className="rounded-2xl border border-[#e8e8ed] bg-white p-5">
                <p className="text-xs font-medium text-[#6e6e73]">
                  {content.adminPortal.overview.totalCategories}
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#1d1d1f]">
                  {overview.categories.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#e8e8ed] bg-white p-5">
                <p className="text-xs font-medium text-[#6e6e73]">
                  {content.adminPortal.overview.newEnquiries}
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#9a7b16]">{newEnquiriesCount}</p>
              </div>
            </div>
          </div>
        ) : null}

        {overview && activeTab === 'products' ? (
          <AdminProductsTab
            products={overview.products}
            categories={overview.categories}
            brands={overview.brands}
            onRefresh={loadOverview}
          />
        ) : null}

        {overview && activeTab === 'categories' ? (
          <AdminCategoriesTab categories={overview.categories} onRefresh={loadOverview} />
        ) : null}

        {overview && activeTab === 'brands' ? (
          <AdminBrandsTab brands={overview.brands} onRefresh={loadOverview} />
        ) : null}

        {overview && activeTab === 'offers' ? (
          <AdminOffersTab offers={overview.offers} onRefresh={loadOverview} />
        ) : null}

        {overview && activeTab === 'showroom' ? (
          <AdminShowroomTab
            showroom={overview.showroom}
            heroSlides={overview.siteSettings?.hero_slides_json ?? []}
            onRefresh={loadOverview}
          />
        ) : null}

        {overview && activeTab === 'enquiries' ? (
          <AdminEnquiriesTab
            enquiries={overview.enquiries}
            isAdmin={user.role === 'admin'}
            onRefresh={loadOverview}
          />
        ) : null}

        {overview && activeTab === 'users' && user.role === 'admin' ? (
          <AdminUsersTab users={overview.users} currentUserId={user.id} onRefresh={loadOverview} />
        ) : null}

        {activeTab === 'security' ? <AdminSecurityTab /> : null}
      </main>
    </div>
  );
}
