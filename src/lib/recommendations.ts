import type { ProductItem } from '@/data/sample-catalog';
import { getProductsFromCms } from '@/lib/cms';
import { dbQuery } from '@/lib/db';

interface ActivitySignalRow {
  event_type: string;
  product_slug: string;
  category_slug: string;
  search_query: string;
}

interface ReviewStatRow {
  product_slug: string;
  avg_rating: number;
  review_count: number;
}

export interface ScoredRecommendation {
  product: ProductItem;
  reason: string;
  score: number;
}

/**
 * Computes personalized decor product recommendations from customer/session views, searches, cart events, and verified ratings.
 */
export async function getPersonalizedRecommendations(options: {
  customerId?: number | null;
  anonSessionId?: string;
  excludeSlug?: string;
  categorySlug?: string;
  limit?: number;
  preloadedProducts?: ProductItem[];
}): Promise<ScoredRecommendation[]> {
  const limit = Math.max(1, Math.min(12, options.limit ?? 4));
  const products = options.preloadedProducts ?? (await getProductsFromCms());
  const available = products.filter(
    (p) => p.status === 'available' && p.slug !== options.excludeSlug,
  );

  if (available.length === 0) {
    return [];
  }

  let signals: ActivitySignalRow[] = [];
  let reviewStats: ReviewStatRow[] = [];

  try {
    const conds: string[] = [];
    const params: unknown[] = [];
    if (options.customerId) {
      params.push(options.customerId);
      conds.push(`customer_id = $${params.length}`);
    }
    if (options.anonSessionId) {
      params.push(options.anonSessionId);
      conds.push(`anon_session_id = $${params.length}`);
    }

    if (conds.length > 0) {
      const sigRes = await dbQuery<ActivitySignalRow>(
        `SELECT event_type, product_slug, category_slug, search_query
         FROM portal_customer_activities
         WHERE (${conds.join(' OR ')})
         ORDER BY created_at DESC
         LIMIT 60`,
        params,
      );
      signals = sigRes.rows;
    }

    const revRes = await dbQuery<ReviewStatRow>(
      `SELECT product_slug,
              ROUND(AVG(rating)::numeric, 1)::float AS avg_rating,
              COUNT(*)::int AS review_count
       FROM portal_product_reviews
       WHERE status = 'published'
       GROUP BY product_slug`,
    );
    reviewStats = revRes.rows;
  } catch {
    // Keep scoring gracefully using catalog metadata when analytics query fails
  }

  const categoryWeights = new Map<string, number>();
  const slugWeights = new Map<string, number>();
  const searchTerms: string[] = [];

  for (const sig of signals) {
    const baseWeight =
      sig.event_type === 'order_placed'
        ? 8
        : sig.event_type === 'add_to_cart' || sig.event_type === 'shortlist_add'
          ? 6
          : sig.event_type === 'review_post'
            ? 5
            : sig.event_type === 'product_view'
              ? 3
              : sig.event_type === 'search'
                ? 4
                : 1;

    if (sig.category_slug) {
      categoryWeights.set(
        sig.category_slug,
        (categoryWeights.get(sig.category_slug) ?? 0) + baseWeight,
      );
    }
    if (sig.product_slug && sig.product_slug !== options.excludeSlug) {
      slugWeights.set(sig.product_slug, (slugWeights.get(sig.product_slug) ?? 0) + baseWeight);
    }
    if (sig.search_query) {
      searchTerms.push(sig.search_query.toLowerCase());
    }
  }

  const ratingMap = new Map(reviewStats.map((r) => [r.product_slug, r]));
  const scored: ScoredRecommendation[] = [];

  for (const product of available) {
    let score = product.featured ? 3 : 0;
    let reason = 'Curated showroom bestseller';

    if (options.categorySlug && product.categorySlug === options.categorySlug) {
      score += 5;
      reason = `Matches ${product.categoryName}`;
    }

    const catScore = categoryWeights.get(product.categorySlug) ?? 0;
    if (catScore > 0) {
      score += catScore * 1.5;
      reason = `Based on your interest in ${product.categoryName}`;
    }

    const exactSlugScore = slugWeights.get(product.slug) ?? 0;
    if (exactSlugScore > 0) {
      score += exactSlugScore;
    }

    if (searchTerms.length > 0) {
      const haystack =
        `${product.name} ${product.categoryName} ${product.subCategory ?? ''} ${product.shortDescription}`.toLowerCase();
      for (const term of searchTerms) {
        if (term.length >= 2 && haystack.includes(term)) {
          score += 7;
          reason = `Matches your search "${term}"`;
          break;
        }
      }
    }

    const ratingInfo = ratingMap.get(product.slug);
    if (ratingInfo && ratingInfo.avg_rating >= 4) {
      score += ratingInfo.avg_rating + Math.min(ratingInfo.review_count, 5);
    }

    scored.push({ product, reason, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
