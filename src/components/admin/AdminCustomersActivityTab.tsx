'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Eye,
  EyeOff,
  Search,
  Sparkles,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  CustomerActivityDto,
  CustomerAdminDto,
  ProductReviewDto,
  TopSearchDto,
} from '@/components/admin/admin-types';

interface AdminCustomersActivityTabProps {
  customers: CustomerAdminDto[];
  activities: CustomerActivityDto[];
  topSearches: TopSearchDto[];
}

interface AdminReviewsTabProps {
  reviews: ProductReviewDto[];
  onRefresh: () => Promise<void>;
}

type ActivityFilter =
  'all' | 'auth' | 'search' | 'product_view' | 'cart_shortlist' | 'review_post' | 'order_placed';

const CUSTOMERS_HEADING = 'Registered Customers & Personalized Insights';
const CUSTOMERS_SUBTITLE =
  'View every customer who signed up or logged in, inspect searches and views, and see recommended products tailored for each buyer.';
const TOP_SEARCHES_HEADING = 'Top Customer Search Queries';
const ACTIVITY_FEED_HEADING = 'Live Customer Activity Feed';
const REVIEWS_HEADING = 'Customer Product Reviews & Moderation';
const REVIEWS_SUBTITLE =
  'Publish, hide, or remove submitted product reviews. Hidden reviews are withheld from storefront product pages immediately.';
const STAT_CUSTOMERS_LABEL = 'Signed-Up Customers';
const STAT_EVENTS_LABEL = 'Tracked Activities';
const STAT_SEARCHES_LABEL = 'Search Queries Logged';
const STAT_RECS_LABEL = 'Active Personalized Feeds';
const FILTER_CUSTOMER_PLACEHOLDER = 'Filter customers by name, mobile or email...';
const FILTER_ACTIVITY_PLACEHOLDER = 'Filter activity by customer, product slug or search term...';
const ISOLATE_LABEL = 'View activity';
const CLEAR_ISOLATION_LABEL = 'Showing selected customer — Reset';
const NO_CUSTOMERS_MSG = 'No registered customers match your search yet.';
const NO_ACTIVITY_MSG = 'No customer activities recorded yet.';
const NO_REVIEWS_MSG = 'No customer reviews submitted yet.';
const GUEST_LABEL = 'Guest visitor';
const RECOMMENDED_LABEL = 'Recommended for this customer:';
const RECENT_SEARCHES_LABEL = 'Recent searches:';
const ORDERS_COUNT_SUFFIX = 'orders';
const REVIEWS_COUNT_SUFFIX = 'reviews';
const LAST_ACTIVE_PREFIX = 'Last login:';
const JOINED_PREFIX = 'Joined:';
const WHATSAPP_OPTIN_BADGE = 'WhatsApp Opt-In';
const VERIFIED_BUYER_BADGE = 'Verified Purchase';
const PUBLISHED_BADGE = 'Published';
const HIDDEN_BADGE = 'Hidden';
const HIDE_BTN = 'Hide';
const PUBLISH_BTN = 'Publish';
const DELETE_BTN = 'Delete';
const STAR_CHAR = '★';

const ACTIVITY_FILTER_TABS: Array<{ id: ActivityFilter; label: string }> = [
  { id: 'all', label: 'All Activity' },
  { id: 'auth', label: 'Signups & Logins' },
  { id: 'search', label: 'Searches' },
  { id: 'product_view', label: 'Product Views' },
  { id: 'cart_shortlist', label: 'Cart & Shortlist' },
  { id: 'review_post', label: 'Reviews' },
  { id: 'order_placed', label: 'Orders' },
];

const EVENT_BADGE_LABELS: Record<string, string> = {
  signup: 'Signup',
  login: 'Login',
  logout: 'Logout',
  search: 'Search',
  product_view: 'Product View',
  add_to_cart: 'Add to Cart',
  shortlist_add: 'Wishlist',
  review_post: 'Review Posted',
  order_placed: 'Order Placed',
};

function formatDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function matchesActivityFilter(eventType: string, filter: ActivityFilter): boolean {
  if (filter === 'all') {
    return true;
  }
  if (filter === 'auth') {
    return eventType === 'signup' || eventType === 'login' || eventType === 'logout';
  }
  if (filter === 'cart_shortlist') {
    return eventType === 'add_to_cart' || eventType === 'shortlist_add';
  }
  return eventType === filter;
}

export function AdminCustomersActivityTab({
  customers,
  activities,
  topSearches,
}: AdminCustomersActivityTabProps) {
  const [customerSearch, setCustomerSearch] = useState('');
  const [activitySearch, setActivitySearch] = useState('');
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');
  const [isolatedCustomerId, setIsolatedCustomerId] = useState<number | null>(null);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) {
      return customers;
    }
    return customers.filter((c) =>
      [c.name, c.email, c.phone, c.auth_provider, c.default_city, ...c.recent_searches]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [customerSearch, customers]);

  const filteredActivities = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    return activities.filter((act) => {
      if (isolatedCustomerId !== null && act.customer_id !== isolatedCustomerId) {
        return false;
      }
      if (!matchesActivityFilter(act.event_type, activityFilter)) {
        return false;
      }
      if (!q) {
        return true;
      }
      return [
        act.customer_name ?? '',
        act.customer_email ?? '',
        act.customer_phone ?? '',
        act.event_type,
        act.product_slug,
        act.category_slug,
        act.search_query,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [activities, activityFilter, activitySearch, isolatedCustomerId]);

  const customersWithRecsCount = customers.filter(
    (c) => Array.isArray(c.recommended_products) && c.recommended_products.length > 0,
  ).length;
  const searchEventsCount = activities.filter((a) => a.event_type === 'search').length;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-[#1e1b16]">{CUSTOMERS_HEADING}</h2>
        <p className="mt-1 text-sm text-[#6b655b]">{CUSTOMERS_SUBTITLE}</p>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
          <p className="text-xs font-medium text-[#6b655b]">{STAT_CUSTOMERS_LABEL}</p>
          <p className="mt-2 text-2xl font-semibold text-[#1e1b16]">{customers.length}</p>
        </div>
        <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
          <p className="text-xs font-medium text-[#6b655b]">{STAT_EVENTS_LABEL}</p>
          <p className="mt-2 text-2xl font-semibold text-[#a44a1d]">{activities.length}</p>
        </div>
        <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
          <p className="text-xs font-medium text-[#6b655b]">{STAT_SEARCHES_LABEL}</p>
          <p className="mt-2 text-2xl font-semibold text-[#1e1b16]">{searchEventsCount}</p>
        </div>
        <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
          <p className="text-xs font-medium text-[#6b655b]">{STAT_RECS_LABEL}</p>
          <p className="mt-2 text-2xl font-semibold text-[#343d32]">{customersWithRecsCount}</p>
        </div>
      </div>

      {/* Top Searches Widget */}
      {topSearches.length > 0 ? (
        <section className="rounded-2xl border border-[#eae5d9] bg-white p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#a44a1d]">
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{TOP_SEARCHES_HEADING}</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {topSearches.map((item) => {
              const badgeLabel = `${item.search_query} (${item.search_count})`;
              return (
                <button
                  key={item.search_query}
                  type="button"
                  onClick={() => {
                    setActivityFilter('search');
                    setActivitySearch(item.search_query);
                  }}
                  className="rounded-full border border-[#eae5d9] bg-[#f7f4ec] px-3.5 py-1.5 text-xs font-semibold text-[#1e1b16] hover:border-[#a44a1d] hover:bg-[#efe9db]"
                >
                  {badgeLabel}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Registered Customers Table */}
      <section className="rounded-2xl border border-[#eae5d9] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eae5d9] pb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1e1b16]">
            <Users className="h-4 w-4 text-[#a44a1d]" aria-hidden="true" />
            <span>{STAT_CUSTOMERS_LABEL}</span>
          </div>
          <input
            type="search"
            value={customerSearch}
            onChange={(e) => setCustomerSearch(e.target.value)}
            placeholder={FILTER_CUSTOMER_PLACEHOLDER}
            className="h-9 w-full max-w-sm rounded-full border border-[#eae5d9] bg-[#f7f4ec] px-4 text-xs text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
          />
        </div>

        {filteredCustomers.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#6b655b]">{NO_CUSTOMERS_MSG}</p>
        ) : (
          <div className="mt-4 space-y-3">
            {filteredCustomers.map((cust) => {
              const providerText = cust.auth_provider.toUpperCase();
              const contactText = [cust.phone, cust.email].filter(Boolean).join(' · ');
              const ordersText = `${cust.orders_count} ${ORDERS_COUNT_SUFFIX}`;
              const reviewsText = `${cust.reviews_count} ${REVIEWS_COUNT_SUFFIX}`;
              const lastLoginText = `${LAST_ACTIVE_PREFIX} ${formatDateTime(cust.last_login_at)}`;
              const joinedText = `${JOINED_PREFIX} ${formatDateTime(cust.created_at)}`;
              const datesLine = `${joinedText} · ${lastLoginText}`;
              const isIsolated = isolatedCustomerId === cust.id;

              return (
                <div
                  key={cust.id}
                  className={`rounded-2xl border p-4 transition-colors ${
                    isIsolated
                      ? 'border-[#a44a1d] bg-[#faf5ec]'
                      : 'border-[#eae5d9] bg-[#f7f4ec]/60'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#1e1b16]">{cust.name}</span>
                        <span className="rounded-full bg-[#1e1b16] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          {providerText}
                        </span>
                        {cust.whatsapp_opt_in ? (
                          <span className="rounded-full bg-[#343d32]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#343d32]">
                            {WHATSAPP_OPTIN_BADGE}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-[#6b655b]">{contactText}</p>
                      <p className="mt-1 text-[11px] text-[#6b655b]">{datesLine}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#eae5d9] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1e1b16]">
                        {ordersText}
                      </span>
                      <span className="rounded-full border border-[#eae5d9] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1e1b16]">
                        {reviewsText}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setIsolatedCustomerId((prev) => (prev === cust.id ? null : cust.id))
                        }
                        className="rounded-full bg-[#a44a1d] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#8d3e17]"
                      >
                        {ISOLATE_LABEL}
                      </button>
                    </div>
                  </div>

                  {cust.recent_searches.length > 0 ? (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-semibold text-[#6b655b]">{RECENT_SEARCHES_LABEL}</span>
                      {cust.recent_searches.map((term) => (
                        <span
                          key={term}
                          className="rounded-full bg-white px-2.5 py-0.5 font-medium text-[#1e1b16]"
                        >
                          {term}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  {cust.recommended_products.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#a44a1d]">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        <span>{RECOMMENDED_LABEL}</span>
                      </span>
                      {cust.recommended_products.map((rec) => (
                        <Link
                          key={rec.slug}
                          href={`/products/${rec.slug}`}
                          target="_blank"
                          className="rounded-full border border-[#eae5d9] bg-white px-2.5 py-0.5 font-medium text-[#1e1b16] hover:border-[#a44a1d] hover:text-[#a44a1d]"
                        >
                          {rec.name}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Chronological Activity Feed */}
      <section className="rounded-2xl border border-[#eae5d9] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eae5d9] pb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1e1b16]">
            <Activity className="h-4 w-4 text-[#a44a1d]" aria-hidden="true" />
            <span>{ACTIVITY_FEED_HEADING}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isolatedCustomerId !== null ? (
              <button
                type="button"
                onClick={() => setIsolatedCustomerId(null)}
                className="rounded-full bg-[#a44a1d] px-3 py-1 text-[11px] font-semibold text-white"
              >
                {CLEAR_ISOLATION_LABEL}
              </button>
            ) : null}
            <input
              type="search"
              value={activitySearch}
              onChange={(e) => setActivitySearch(e.target.value)}
              placeholder={FILTER_ACTIVITY_PLACEHOLDER}
              className="h-9 w-64 rounded-full border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-xs text-[#1e1b16] focus:border-[#a44a1d] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {ACTIVITY_FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActivityFilter(tab.id)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                activityFilter === tab.id
                  ? 'bg-[#1e1b16] text-white'
                  : 'border border-[#eae5d9] bg-[#f7f4ec] text-[#6b655b] hover:text-[#1e1b16]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filteredActivities.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#6b655b]">{NO_ACTIVITY_MSG}</p>
        ) : (
          <div className="mt-4 divide-y divide-[#eae5d9]">
            {filteredActivities.slice(0, 120).map((act) => {
              const actorName =
                act.customer_name || act.customer_email || act.customer_phone || GUEST_LABEL;
              const eventLabel = EVENT_BADGE_LABELS[act.event_type] ?? act.event_type;
              const detailText = [
                act.search_query ? `"${act.search_query}"` : '',
                act.product_slug,
                act.category_slug,
              ]
                .filter(Boolean)
                .join(' · ');
              const timeStr = formatDateTime(act.created_at);

              return (
                <div
                  key={act.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full bg-[#efe9db] px-2.5 py-0.5 text-[11px] font-semibold text-[#1e1b16]">
                      {eventLabel}
                    </span>
                    <span className="font-semibold text-[#1e1b16]">{actorName}</span>
                    {detailText ? (
                      <span className="font-medium text-[#a44a1d]">{detailText}</span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-[#6b655b]">
                    <span>{act.ip}</span>
                    <span>{timeStr}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export function AdminReviewsTab({ reviews, onRefresh }: AdminReviewsTabProps) {
  const [filterStatus, setFilterStatus] = useState<'all' | 'published' | 'hidden'>('all');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const filteredReviews = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reviews.filter((r) => {
      if (filterStatus !== 'all' && r.status !== filterStatus) {
        return false;
      }
      if (!q) {
        return true;
      }
      return [r.product_slug, r.customer_name, r.title, r.comment]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [filterStatus, query, reviews]);

  async function toggleStatus(review: ProductReviewDto) {
    setBusyId(review.id);
    try {
      const nextStatus = review.status === 'published' ? 'hidden' : 'published';
      const res = await fetch('/api/admin/reviews', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: review.id, status: nextStatus }),
      });
      if (res.ok) {
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: number) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/reviews?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#1e1b16]">{REVIEWS_HEADING}</h2>
          <p className="mt-1 text-sm text-[#6b655b]">{REVIEWS_SUBTITLE}</p>
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={FILTER_ACTIVITY_PLACEHOLDER}
          className="h-9 w-full max-w-xs rounded-full border border-[#eae5d9] bg-white px-4 text-xs text-[#1e1b16] focus:border-[#a44a1d] focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', 'published', 'hidden'] as const).map((statusKey) => (
          <button
            key={statusKey}
            type="button"
            onClick={() => setFilterStatus(statusKey)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
              filterStatus === statusKey
                ? 'bg-[#1e1b16] text-white'
                : 'border border-[#eae5d9] bg-white text-[#6b655b] hover:text-[#1e1b16]'
            }`}
          >
            {statusKey}
          </button>
        ))}
      </div>

      {filteredReviews.length === 0 ? (
        <div className="rounded-2xl border border-[#eae5d9] bg-white py-12 text-center text-xs text-[#6b655b]">
          {NO_REVIEWS_MSG}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReviews.map((review) => {
            const ratingStr = `${review.rating}${STAR_CHAR}`;
            const dateStr = formatDateTime(review.created_at);
            const isBusy = busyId === review.id;
            return (
              <article key={review.id} className="rounded-2xl border border-[#eae5d9] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#efe9db] px-2.5 py-0.5 text-xs font-bold text-[#a44a1d]">
                        <Star className="h-3 w-3 fill-[#a44a1d]" aria-hidden="true" />
                        <span>{ratingStr}</span>
                      </span>
                      <span className="text-sm font-semibold text-[#1e1b16]">
                        {review.customer_name}
                      </span>
                      {review.verified_purchase ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#343d32]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#343d32]">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          <span>{VERIFIED_BUYER_BADGE}</span>
                        </span>
                      ) : null}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          review.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {review.status === 'published' ? PUBLISHED_BADGE : HIDDEN_BADGE}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#6b655b]">
                      <Link
                        href={`/products/${review.product_slug}`}
                        target="_blank"
                        className="font-semibold text-[#a44a1d] hover:underline"
                      >
                        {review.product_slug}
                      </Link>
                      <span>{dateStr}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void toggleStatus(review)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#eae5d9] bg-[#f7f4ec] px-3 text-xs font-semibold text-[#1e1b16] hover:bg-[#efe9db] disabled:opacity-50"
                    >
                      {review.status === 'published' ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{HIDE_BTN}</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{PUBLISH_BTN}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(review.id)}
                      aria-label={DELETE_BTN}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {review.title ? (
                  <p className="mt-3 text-sm font-semibold text-[#1e1b16]">{review.title}</p>
                ) : null}
                <p className="mt-1 text-sm leading-relaxed text-[#6b655b]">{review.comment}</p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
