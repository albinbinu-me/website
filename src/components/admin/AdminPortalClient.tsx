'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertTriangle, Clock, Lock, LogOut, RefreshCw, Shield } from 'lucide-react';
import {
  AdminBrandsTab,
  AdminCategoriesTab,
  AdminOffersTab,
} from '@/components/admin/AdminCatalogTabs';
import {
  AdminCustomersActivityTab,
  AdminReviewsTab,
} from '@/components/admin/AdminCustomersActivityTab';
import {
  AdminEnquiriesTab,
  AdminSecurityTab,
  AdminShowroomTab,
  AdminUsersTab,
} from '@/components/admin/AdminOperationsTabs';
import { AdminOrdersTab } from '@/components/admin/AdminOrdersTab';
import { AdminProductsTab } from '@/components/admin/AdminProductsTab';
import { AdminVisitorsSecurityTab } from '@/components/admin/AdminVisitorsSecurityTab';
import type { OverviewPayload, PortalTab, PortalUserDto } from '@/components/admin/admin-types';
import { content } from '@/content/site';

interface AdminPortalClientProps {
  initialUser: PortalUserDto | null;
  initialSessionNotice?: string;
}

const ADMIN_IDLE_LIMIT_SECONDS = 600;
const ADMIN_WARNING_AT_SECONDS = 540;
const SESSION_TIMEOUT_MESSAGE =
  'Session locked after 10 minutes of inactivity. Please sign in again.';
const WARNING_MODAL_TITLE = 'Banking Session Inactivity Warning';
const WARNING_MODAL_SUB =
  'For security, your Mall of Decor Admin session will automatically sign out when the timer reaches 0:00.';
const CONTINUE_SESSION_CTA = 'Continue Session';
const AUTO_LOCK_PREFIX = 'Auto-lock';
const CACHE_PREFIX = 'Cache:';
const TOTAL_CUSTOMERS_STAT = 'Signed-Up Customers';
const PENDING_REVIEWS_STAT = 'Published Reviews';

function formatCountdown(secondsLeft: number): string {
  const safe = Math.max(0, Math.floor(secondsLeft));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function AdminPortalClient({ initialUser, initialSessionNotice }: AdminPortalClientProps) {
  const [user, setUser] = useState<PortalUserDto | null>(initialUser);
  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [refreshMinutes, setRefreshMinutes] = useState<number>(3);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [cacheBadge, setCacheBadge] = useState<string>('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(initialSessionNotice ?? null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [idleRemaining, setIdleRemaining] = useState<number>(ADMIN_IDLE_LIMIT_SECONDS);
  const [pinging, setPinging] = useState(false);

  const etagRef = useRef<string>('');
  const lastActivityAtRef = useRef<number>(0);

  const purgeClientSession = useCallback((notice?: string) => {
    setUser(null);
    setOverview(null);
    setLastSyncedAt(null);
    setCacheBadge('');
    etagRef.current = '';
    setActiveTab('overview');
    if (notice) {
      setLoginError(notice);
    }
  }, []);

  const loadOverview = useCallback(
    async (options?: { poll?: boolean; fresh?: boolean }) => {
      setLoadingData(true);
      try {
        const params = new URLSearchParams();
        if (options?.poll) {
          params.set('poll', '1');
        }
        if (options?.fresh) {
          params.set('fresh', '1');
        }
        const qs = params.toString();
        const url = qs ? `/api/admin/overview?${qs}` : '/api/admin/overview';
        const headers: Record<string, string> = {};
        if (!options?.fresh && etagRef.current) {
          headers['If-None-Match'] = etagRef.current;
        }

        const res = await fetch(url, { cache: 'no-store', headers });

        if (res.status === 401) {
          const errJson = (await res.json().catch(() => ({}))) as { code?: string };
          const msg = errJson.code === 'SESSION_IDLE_TIMEOUT' ? SESSION_TIMEOUT_MESSAGE : undefined;
          purgeClientSession(msg);
          return;
        }

        const nextEtag = res.headers.get('ETag');
        if (nextEtag) {
          etagRef.current = nextEtag;
        }
        const cacheHeader = res.headers.get('X-Admin-Cache') || '';
        if (res.status === 304) {
          setCacheBadge('304');
          setLastSyncedAt(new Date());
          return;
        }

        if (!res.ok) {
          return;
        }

        const data = (await res.json()) as OverviewPayload;
        setOverview(data);
        setUser(data.user);
        setCacheBadge(cacheHeader);
        setLastSyncedAt(new Date());
      } finally {
        setLoadingData(false);
      }
    },
    [purgeClientSession],
  );

  const refreshOverviewDirect = useCallback(() => loadOverview({ fresh: true }), [loadOverview]);

  const handleLogout = useCallback(
    async (notice?: string) => {
      try {
        await fetch('/api/admin/auth/logout', { method: 'POST' });
      } finally {
        purgeClientSession(notice);
      }
    },
    [purgeClientSession],
  );

  const handleContinueSession = useCallback(async () => {
    setPinging(true);
    try {
      const res = await fetch('/api/admin/auth/ping', { method: 'POST' });
      if (res.status === 401) {
        purgeClientSession(SESSION_TIMEOUT_MESSAGE);
        return;
      }
      if (res.ok) {
        lastActivityAtRef.current = Date.now();
        setIdleRemaining(ADMIN_IDLE_LIMIT_SECONDS);
      }
    } finally {
      setPinging(false);
    }
  }, [purgeClientSession]);

  useEffect(() => {
    if (!user) {
      return;
    }
    lastActivityAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      void loadOverview({ fresh: true });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadOverview, user]);

  useEffect(() => {
    if (!user || refreshMinutes <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      void loadOverview({ poll: true });
    }, refreshMinutes * 60_000);
    return () => window.clearInterval(timer);
  }, [loadOverview, refreshMinutes, user]);

  // Banking 10-minute inactivity guard
  useEffect(() => {
    if (!user) {
      return;
    }
    lastActivityAtRef.current = Date.now();

    function markActivity() {
      const elapsedSec = Math.floor((Date.now() - lastActivityAtRef.current) / 1000);
      // Do not silently dismiss the 60s warning banner once triggered — require explicit Continue Session click
      if (elapsedSec < ADMIN_WARNING_AT_SECONDS) {
        lastActivityAtRef.current = Date.now();
      }
    }

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    for (const evt of events) {
      window.addEventListener(evt, markActivity, { passive: true });
    }

    let firedAutoLogout = false;
    const tick = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - lastActivityAtRef.current) / 1000);
      const remaining = Math.max(0, ADMIN_IDLE_LIMIT_SECONDS - elapsed);
      setIdleRemaining(remaining);

      if (remaining === 0 && !firedAutoLogout) {
        firedAutoLogout = true;
        void handleLogout(SESSION_TIMEOUT_MESSAGE);
      }
    }, 1000);

    return () => {
      for (const evt of events) {
        window.removeEventListener(evt, markActivity);
      }
      window.clearInterval(tick);
    };
  }, [handleLogout, user]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { user?: PortalUserDto; error?: string };
      if (!res.ok || !data.user) {
        setLoginError(data.error || content.adminPortal.login.errorFallback);
        return;
      }
      setUser(data.user);
      setPassword('');
      lastActivityAtRef.current = Date.now();
      setIdleRemaining(ADMIN_IDLE_LIMIT_SECONDS);
    } catch {
      setLoginError(content.adminPortal.login.errorFallback);
    } finally {
      setLoggingIn(false);
    }
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f4ec] px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#eae5d9] bg-white p-8 shadow-sm">
          <div className="text-center">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-[#1e1b16] p-1">
              <Image
                src={content.brand.logoPath}
                alt={content.brand.logoAlt}
                width={48}
                height={48}
                className="h-full w-full object-contain"
              />
            </span>
            <h1 className="mt-4 font-serif text-2xl font-semibold tracking-tight text-[#1e1b16]">
              {content.adminPortal.title}
            </h1>
            <p className="mt-1 text-sm text-[#6b655b]">{content.adminPortal.login.description}</p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#f1ecdf] px-3 py-1 text-[11px] font-medium text-[#343d32]">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{content.adminPortal.securityBadge}</span>
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1e1b16]">
                {content.adminPortal.login.emailLabel}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={content.adminPortal.login.emailPlaceholder}
                className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1e1b16]">
                {content.adminPortal.login.passwordLabel}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={content.adminPortal.login.passwordPlaceholder}
                className="h-11 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
              />
            </div>

            {loginError ? (
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {loginError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={loggingIn}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1e1b16] text-sm font-semibold text-white transition-colors hover:bg-[#a44a1d]"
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
            <Link href="/" className="text-xs font-medium text-[#6b655b] hover:text-[#a44a1d]">
              {content.adminPortal.viewStorefrontLabel}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: PortalTab; label: string }> = [
    { id: 'overview', label: content.adminPortal.tabs.overview },
    { id: 'orders', label: content.adminPortal.tabs.orders },
    { id: 'customers', label: content.adminPortal.tabs.customers },
    { id: 'reviews', label: content.adminPortal.tabs.reviews },
    { id: 'products', label: content.adminPortal.tabs.products },
    { id: 'categories', label: content.adminPortal.tabs.categories },
    { id: 'brands', label: content.adminPortal.tabs.brands },
    { id: 'offers', label: content.adminPortal.tabs.offers },
    { id: 'showroom', label: content.adminPortal.tabs.showroom },
    { id: 'enquiries', label: content.adminPortal.tabs.enquiries },
    ...(user.role === 'admin'
      ? [
          { id: 'visitors' as const, label: content.adminPortal.tabs.visitors },
          { id: 'users' as const, label: content.adminPortal.tabs.users },
        ]
      : []),
    { id: 'security', label: content.adminPortal.tabs.security },
  ];

  const now = new Date();
  const activeOffersCount =
    overview?.offers.filter((o) => new Date(o.start_date) <= now && new Date(o.end_date) >= now)
      .length ?? 0;
  const inStockCount = overview?.products.filter((p) => p.status === 'available').length ?? 0;
  const newEnquiriesCount = overview?.enquiries.filter((e) => e.status === 'new').length ?? 0;
  const totalOrdersCount = overview?.orders?.length ?? 0;
  const customersCount = overview?.customers?.length ?? 0;
  const publishedReviewsCount =
    overview?.reviews?.filter((r) => r.status === 'published').length ?? 0;

  const formattedSyncTime = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : null;
  const userSummaryLabel = formattedSyncTime
    ? `${user.name} (${user.role}) · ${content.adminPortal.common.syncedPrefix} ${formattedSyncTime}`
    : `${user.name} (${user.role})`;
  const idleCountdownDisplay = `${AUTO_LOCK_PREFIX} ${formatCountdown(idleRemaining)}`;
  const cacheDisplayText = cacheBadge ? `${CACHE_PREFIX} ${cacheBadge}` : '';
  const showInactivityWarning =
    idleRemaining > 0 && idleRemaining <= ADMIN_IDLE_LIMIT_SECONDS - ADMIN_WARNING_AT_SECONDS;

  return (
    <div className="min-h-screen bg-[#f7f4ec]">
      <header className="sticky top-0 z-30 border-b border-[#eae5d9] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-[#1e1b16] p-1">
              <Image
                src={content.brand.logoPath}
                alt={content.brand.logoAlt}
                width={34}
                height={34}
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <h1 className="font-serif text-lg font-semibold text-[#1e1b16]">
                {content.adminPortal.title}
              </h1>
              <p className="text-xs text-[#6b655b]">{userSummaryLabel}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              title={WARNING_MODAL_TITLE}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold tabular-nums ${
                showInactivityWarning
                  ? 'border-[#a44a1d] bg-[#a44a1d] text-white'
                  : 'border-[#eae5d9] bg-[#f7f4ec] text-[#343d32]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{idleCountdownDisplay}</span>
            </span>

            {cacheDisplayText ? (
              <span className="hidden rounded-full border border-[#eae5d9] bg-[#f1ecdf] px-2.5 py-1 text-[11px] font-semibold text-[#6b655b] md:inline-flex">
                {cacheDisplayText}
              </span>
            ) : null}

            <select
              aria-label={content.adminPortal.common.autoSyncLabel}
              value={refreshMinutes}
              onChange={(e) => setRefreshMinutes(Number(e.target.value))}
              className="h-9 rounded-full border border-[#eae5d9] bg-[#f7f4ec] px-3 text-xs font-medium text-[#1e1b16] focus:border-[#a44a1d] focus:outline-none"
            >
              <option value={1}>{content.adminPortal.common.autoSync1m}</option>
              <option value={3}>{content.adminPortal.common.autoSync3m}</option>
              <option value={5}>{content.adminPortal.common.autoSync5m}</option>
              <option value={10}>{content.adminPortal.common.autoSync10m}</option>
              <option value={0}>{content.adminPortal.common.autoSyncOff}</option>
            </select>
            <button
              type="button"
              onClick={() => void loadOverview({ fresh: true })}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#eae5d9] bg-white px-3.5 text-xs font-semibold text-[#1e1b16] hover:bg-[#f1ecdf]"
            >
              <RefreshCw
                className={loadingData ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'}
                aria-hidden="true"
              />
              <span>{content.adminPortal.common.refresh}</span>
            </button>
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-full border border-[#eae5d9] bg-white px-3.5 text-xs font-semibold text-[#1e1b16] hover:bg-[#f1ecdf]"
            >
              {content.adminPortal.viewStorefrontLabel}
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1e1b16] px-4 text-xs font-semibold text-white hover:bg-[#a44a1d]"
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
                    ? 'bg-[#1e1b16] text-white'
                    : 'bg-[#f7f4ec] text-[#1e1b16] hover:bg-[#efe9db]'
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
          <p className="text-sm text-[#6b655b]">{content.adminPortal.common.loading}</p>
        ) : null}

        {overview && activeTab === 'overview' ? (
          <div className="space-y-6">
            <h2 className="font-serif text-2xl font-semibold text-[#1e1b16]">
              {content.adminPortal.overview.heading}
            </h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
                <p className="text-xs font-medium text-[#6b655b]">{TOTAL_CUSTOMERS_STAT}</p>
                <p className="mt-2 text-2xl font-semibold text-[#a44a1d]">{customersCount}</p>
              </div>
              <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
                <p className="text-xs font-medium text-[#6b655b]">
                  {content.adminPortal.overview.totalOrders}
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#1e1b16]">{totalOrdersCount}</p>
              </div>
              <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
                <p className="text-xs font-medium text-[#6b655b]">{PENDING_REVIEWS_STAT}</p>
                <p className="mt-2 text-2xl font-semibold text-[#343d32]">
                  {publishedReviewsCount}
                </p>
              </div>
              <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
                <p className="text-xs font-medium text-[#6b655b]">
                  {content.adminPortal.overview.newEnquiries}
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#a44a1d]">{newEnquiriesCount}</p>
              </div>
              <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
                <p className="text-xs font-medium text-[#6b655b]">
                  {content.adminPortal.overview.totalProducts}
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#1e1b16]">
                  {overview.products.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
                <p className="text-xs font-medium text-[#6b655b]">
                  {content.adminPortal.overview.inStockProducts}
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#343d32]">{inStockCount}</p>
              </div>
              <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
                <p className="text-xs font-medium text-[#6b655b]">
                  {content.adminPortal.overview.activeOffers}
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#1e1b16]">{activeOffersCount}</p>
              </div>
              <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
                <p className="text-xs font-medium text-[#6b655b]">
                  {content.adminPortal.overview.totalCategories}
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#1e1b16]">
                  {overview.categories.length}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {overview && activeTab === 'orders' ? (
          <AdminOrdersTab orders={overview.orders ?? []} onRefresh={refreshOverviewDirect} />
        ) : null}

        {overview && activeTab === 'customers' ? (
          <AdminCustomersActivityTab
            customers={overview.customers ?? []}
            activities={overview.customerActivities ?? []}
            topSearches={overview.topSearches ?? []}
          />
        ) : null}

        {overview && activeTab === 'reviews' ? (
          <AdminReviewsTab reviews={overview.reviews ?? []} onRefresh={refreshOverviewDirect} />
        ) : null}

        {overview && activeTab === 'products' ? (
          <AdminProductsTab
            products={overview.products}
            categories={overview.categories}
            brands={overview.brands}
            onRefresh={refreshOverviewDirect}
          />
        ) : null}

        {overview && activeTab === 'categories' ? (
          <AdminCategoriesTab categories={overview.categories} onRefresh={refreshOverviewDirect} />
        ) : null}

        {overview && activeTab === 'brands' ? (
          <AdminBrandsTab brands={overview.brands} onRefresh={refreshOverviewDirect} />
        ) : null}

        {overview && activeTab === 'offers' ? (
          <AdminOffersTab offers={overview.offers} onRefresh={refreshOverviewDirect} />
        ) : null}

        {overview && activeTab === 'showroom' ? (
          <AdminShowroomTab
            showroom={overview.showroom}
            heroSlides={overview.siteSettings?.hero_slides_json ?? []}
            onRefresh={refreshOverviewDirect}
          />
        ) : null}

        {overview && activeTab === 'enquiries' ? (
          <AdminEnquiriesTab
            enquiries={overview.enquiries}
            isAdmin={user.role === 'admin'}
            onRefresh={refreshOverviewDirect}
          />
        ) : null}

        {overview && activeTab === 'visitors' && user.role === 'admin' ? (
          <AdminVisitorsSecurityTab
            logs={overview.visitorLogs ?? []}
            blockedIps={overview.blockedIps ?? []}
            securityMeta={overview.securityMeta ?? null}
            onRefresh={refreshOverviewDirect}
          />
        ) : null}

        {overview && activeTab === 'users' && user.role === 'admin' ? (
          <AdminUsersTab
            users={overview.users}
            currentUserId={user.id}
            onRefresh={refreshOverviewDirect}
          />
        ) : null}

        {activeTab === 'security' ? (
          <AdminSecurityTab
            activeSessionsCount={overview?.securityMeta?.activeSessionsCount}
            onSignedOutAll={() => purgeClientSession()}
          />
        ) : null}
      </main>

      {/* Banking 60-second inactivity countdown modal */}
      {showInactivityWarning ? (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label={WARNING_MODAL_TITLE}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1b16]/65 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-3xl border border-[#eae5d9] bg-white p-7 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#a44a1d]/10 text-[#a44a1d]">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#1e1b16]">
                  {WARNING_MODAL_TITLE}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6b655b]">{WARNING_MODAL_SUB}</p>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-[#eae5d9] bg-[#f7f4ec] py-4 text-center">
              <span className="font-serif text-4xl font-semibold tabular-nums text-[#a44a1d]">
                {formatCountdown(idleRemaining)}
              </span>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={pinging}
                onClick={() => void handleContinueSession()}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-[#1e1b16] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#a44a1d] disabled:opacity-50"
              >
                {CONTINUE_SESSION_CTA}
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex h-11 items-center justify-center rounded-full border border-[#eae5d9] bg-white px-5 text-xs font-semibold text-[#1e1b16] hover:bg-[#f1ecdf]"
              >
                {content.adminPortal.logoutLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
