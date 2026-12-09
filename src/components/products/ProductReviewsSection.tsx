'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Lock, MessageSquarePlus, Star, Trash2 } from 'lucide-react';
import { useCustomerAuth } from '@/components/auth/CustomerAuthProvider';
import { content } from '@/content/site';

export interface ProductReviewItem {
  id: number;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface ProductReviewsInitialData {
  averageRating: number;
  totalReviews: number;
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
  reviews: ProductReviewItem[];
}

interface ProductReviewsSectionProps {
  productSlug: string;
  productName: string;
  initialData: ProductReviewsInitialData;
}

type ReviewSort = 'newest' | 'highest' | 'lowest';

const STAR_VALUES = [1, 2, 3, 4, 5] as const;
const HISTOGRAM_ROWS = [5, 4, 3, 2, 1] as const;
const SORT_LABELS: Record<ReviewSort, string> = {
  newest: 'Newest first',
  highest: 'Highest rated',
  lowest: 'Lowest rated',
};
const RATING_SCALE_SUFFIX = '/ 5';
const REVIEW_TITLE_LABEL = 'Review headline (optional)';
const REVIEW_TITLE_PLACEHOLDER = 'e.g. Beautiful craftsmanship on our living room wall';
const REVIEW_COMMENT_LABEL = 'Your review';
const REVIEW_COMMENT_PLACEHOLDER =
  'Share build quality, finish colour in daylight, size accuracy or delivery experience...';
const YOUR_RATING_LABEL = 'Your rating';
const SUBMIT_REVIEW_CTA = 'Submit review';
const UPDATE_REVIEW_CTA = 'Update review';
const SAVING_REVIEW_LABEL = 'Saving review...';
const DELETE_REVIEW_CTA = 'Delete my review';
const EDITING_EXISTING_NOTE = 'You have already reviewed this product — update anytime.';
const REVIEW_SAVED_NOTE = 'Thank you! Your review is now live.';
const REVIEW_DELETED_NOTE = 'Your review has been removed.';
const STAR_SUFFIX = '★';

function formatReviewDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate.slice(0, 10);
  }
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function ProductReviewsSection({
  productSlug,
  productName,
  initialData,
}: ProductReviewsSectionProps) {
  const { customer, openAuthModal } = useCustomerAuth();
  const [averageRating, setAverageRating] = useState(initialData.averageRating);
  const [totalReviews, setTotalReviews] = useState(initialData.totalReviews);
  const [breakdown, setBreakdown] = useState(initialData.breakdown);
  const [reviews, setReviews] = useState<ProductReviewItem[]>(initialData.reviews);
  const [verifiedPurchase, setVerifiedPurchase] = useState(false);
  const [hasExistingReview, setHasExistingReview] = useState(false);
  const [sortBy, setSortBy] = useState<ReviewSort>('newest');

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const refreshReviews = useCallback(async () => {
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(productSlug)}/reviews`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        return;
      }
      const data = (await res.json()) as {
        averageRating: number;
        totalReviews: number;
        breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
        verifiedPurchase: boolean;
        myReview: {
          rating: number;
          title: string;
          comment: string;
        } | null;
        reviews: ProductReviewItem[];
      };
      setAverageRating(data.averageRating);
      setTotalReviews(data.totalReviews);
      setBreakdown(data.breakdown);
      setReviews(data.reviews);
      setVerifiedPurchase(Boolean(data.verifiedPurchase));
      if (data.myReview) {
        setHasExistingReview(true);
        setRating(data.myReview.rating);
        setTitle(data.myReview.title);
        setComment(data.myReview.comment);
      } else {
        setHasExistingReview(false);
      }
    } catch {
      // Keep SSR review data intact if refresh fails
    }
  }, [productSlug]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshReviews();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [customer?.id, refreshReviews]);

  const sortedReviews = useMemo(() => {
    const copy = [...reviews];
    if (sortBy === 'highest') {
      copy.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'lowest') {
      copy.sort((a, b) => a.rating - b.rating);
    }
    return copy;
  }, [reviews, sortBy]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!customer) {
      openAuthModal('login');
      return;
    }

    if (comment.trim().length < 8) {
      setErrorMsg('Please write at least 8 characters describing your experience.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(productSlug)}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          title: title.trim(),
          comment: comment.trim(),
        }),
      });
      if (res.status === 401) {
        openAuthModal('login');
        return;
      }
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(payload.error || 'Could not save review right now.');
        return;
      }
      setSuccessMsg(REVIEW_SAVED_NOTE);
      await refreshReviews();
    } catch {
      setErrorMsg('Network issue saving review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!customer) {
      return;
    }
    setDeleting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(productSlug)}/reviews`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setHasExistingReview(false);
        setTitle('');
        setComment('');
        setRating(5);
        setSuccessMsg(REVIEW_DELETED_NOTE);
        await refreshReviews();
      }
    } finally {
      setDeleting(false);
    }
  }

  const countSummaryLabel =
    totalReviews === 1 ? '1 verified rating & review' : `${totalReviews} customer ratings`;
  const scoreDisplay = totalReviews > 0 ? averageRating.toFixed(1) : '0.0';
  const signedInAsNote = customer ? `Posting as ${customer.name}` : '';
  const productReviewAria = `${content.productDetail.reviewsHeading} — ${productName}`;

  return (
    <section
      id="reviews"
      aria-label={productReviewAria}
      className="mt-14 border-t border-[#eae5d9] pt-12"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a44a1d]">
            {productName}
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#1e1b16] sm:text-3xl">
            {content.productDetail.reviewsHeading}
          </h2>
        </div>
        {reviews.length > 1 ? (
          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as ReviewSort)}
            aria-label={content.productsPage.sortLabel}
            className="h-10 rounded-full border border-[#eae5d9] bg-white px-4 text-xs font-medium text-[#1e1b16] focus:border-[#a44a1d] focus:outline-none"
          >
            {(Object.keys(SORT_LABELS) as ReviewSort[]).map((key) => (
              <option key={key} value={key}>
                {SORT_LABELS[key]}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Rating Histogram & Login-Gated Composer */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-[#eae5d9] bg-white p-6">
            <div className="flex items-center gap-5 border-b border-[#eae5d9] pb-5">
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-serif text-4xl font-semibold text-[#1e1b16]">
                    {scoreDisplay}
                  </span>
                  <span className="text-sm font-medium text-[#6b655b]">{RATING_SCALE_SUFFIX}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-1">
                  {STAR_VALUES.map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${
                        star <= Math.round(averageRating)
                          ? 'fill-[#a44a1d] text-[#a44a1d]'
                          : 'text-[#d9d2c4]'
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <p className="mt-1 text-xs text-[#6b655b]">{countSummaryLabel}</p>
              </div>

              <div className="flex-1 space-y-1.5">
                {HISTOGRAM_ROWS.map((star) => {
                  const count = breakdown[star] ?? 0;
                  const percent = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                  const rowLabel = `${star}${STAR_SUFFIX}`;
                  const countText = `${count}`;
                  return (
                    <div key={star} className="flex items-center gap-2 text-xs">
                      <span className="w-6 shrink-0 font-medium text-[#1e1b16]">{rowLabel}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#efe9db]">
                        <div
                          className="h-full rounded-full bg-[#a44a1d] transition-all"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="w-6 shrink-0 text-right tabular-nums text-[#6b655b]">
                        {countText}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {!customer ? (
              <div className="mt-5 rounded-xl border border-[#eae5d9] bg-[#f1ecdf] p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#a44a1d]">
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-[#1e1b16]">
                      {content.productDetail.reviewsWriteHeading}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#6b655b]">
                      {content.productDetail.reviewsLoginPrompt}
                    </p>
                    <button
                      type="button"
                      onClick={() => openAuthModal('login')}
                      className="mt-3 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#1e1b16] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#343d32]"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{content.productDetail.reviewsLoginCta}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1e1b16]">
                      {content.productDetail.reviewsWriteHeading}
                    </h3>
                    <p className="text-xs text-[#6b655b]">{signedInAsNote}</p>
                  </div>
                  {verifiedPurchase ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#343d32]/10 px-2.5 py-1 text-[11px] font-semibold text-[#343d32]">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      <span>{content.productDetail.verifiedPurchaseBadge}</span>
                    </span>
                  ) : null}
                </div>

                {hasExistingReview ? (
                  <p className="rounded-lg bg-[#f1ecdf] px-3 py-2 text-xs text-[#6b655b]">
                    {EDITING_EXISTING_NOTE}
                  </p>
                ) : null}

                <div>
                  <span className="block text-xs font-semibold text-[#1e1b16]">
                    {YOUR_RATING_LABEL}
                  </span>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    {STAR_VALUES.map((star) => {
                      const active = star <= rating;
                      const starAria = `${star} ${STAR_SUFFIX}`;
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          aria-label={starAria}
                          aria-pressed={active}
                          className="rounded-lg p-1 transition-transform hover:scale-110"
                        >
                          <Star
                            className={`h-6 w-6 ${
                              active
                                ? 'fill-[#a44a1d] text-[#a44a1d]'
                                : 'text-[#d9d2c4] hover:text-[#a44a1d]/60'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="review-title"
                    className="block text-xs font-semibold text-[#1e1b16]"
                  >
                    {REVIEW_TITLE_LABEL}
                  </label>
                  <input
                    id="review-title"
                    type="text"
                    maxLength={120}
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder={REVIEW_TITLE_PLACEHOLDER}
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] px-3.5 text-sm text-[#1e1b16] placeholder:text-[#6b655b]/70 focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="review-comment"
                    className="block text-xs font-semibold text-[#1e1b16]"
                  >
                    {REVIEW_COMMENT_LABEL}
                  </label>
                  <textarea
                    id="review-comment"
                    rows={3}
                    maxLength={1200}
                    required
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    placeholder={REVIEW_COMMENT_PLACEHOLDER}
                    className="mt-1.5 w-full rounded-xl border border-[#eae5d9] bg-[#f7f4ec] p-3.5 text-sm text-[#1e1b16] placeholder:text-[#6b655b]/70 focus:border-[#a44a1d] focus:bg-white focus:outline-none"
                  />
                </div>

                {errorMsg ? (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {errorMsg}
                  </p>
                ) : null}
                {successMsg ? (
                  <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                    {successMsg}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-10 items-center justify-center rounded-full bg-[#a44a1d] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#8d3e17] disabled:opacity-50"
                  >
                    {submitting
                      ? SAVING_REVIEW_LABEL
                      : hasExistingReview
                        ? UPDATE_REVIEW_CTA
                        : SUBMIT_REVIEW_CTA}
                  </button>

                  {hasExistingReview ? (
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleDelete}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#eae5d9] px-4 text-xs font-semibold text-[#6b655b] transition-colors hover:border-red-300 hover:text-red-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{DELETE_REVIEW_CTA}</span>
                    </button>
                  ) : null}
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Review Cards */}
        <div className="space-y-4 lg:col-span-7">
          {sortedReviews.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#eae5d9] bg-white px-6 py-14 text-center">
              <Star className="h-8 w-8 text-[#d9d2c4]" aria-hidden="true" />
              <h3 className="mt-3 font-serif text-lg font-semibold text-[#1e1b16]">
                {content.productDetail.reviewsEmptyTitle}
              </h3>
              <p className="mt-1 max-w-sm text-sm text-[#6b655b]">
                {content.productDetail.reviewsEmptyDesc}
              </p>
            </div>
          ) : (
            sortedReviews.map((review) => {
              const dateLabel = formatReviewDate(review.createdAt);
              return (
                <article
                  key={review.id}
                  className="rounded-2xl border border-[#eae5d9] bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-sm font-semibold text-[#1e1b16]">
                        {review.customerName}
                      </span>
                      {review.verifiedPurchase ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#343d32]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#343d32]">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          <span>{content.productDetail.verifiedPurchaseBadge}</span>
                        </span>
                      ) : null}
                    </div>
                    <span className="text-xs text-[#6b655b]">{dateLabel}</span>
                  </div>

                  <div className="mt-2 flex items-center gap-1">
                    {STAR_VALUES.map((star) => (
                      <Star
                        key={star}
                        className={`h-3.5 w-3.5 ${
                          star <= review.rating ? 'fill-[#a44a1d] text-[#a44a1d]' : 'text-[#d9d2c4]'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>

                  {review.title ? (
                    <h4 className="mt-2.5 text-sm font-semibold text-[#1e1b16]">{review.title}</h4>
                  ) : null}
                  <p className="mt-1.5 text-sm leading-relaxed text-[#6b655b]">{review.comment}</p>
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
