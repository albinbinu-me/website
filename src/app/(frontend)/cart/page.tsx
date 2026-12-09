import type { Metadata } from 'next';
import { CartPageClient } from '@/components/cart/CartPageClient';
import { RecommendedProductsStrip } from '@/components/products/RecommendedProductsStrip';
import { content } from '@/content/site';
import { getCustomerSession } from '@/lib/auth';
import { getOrReadAnonSessionId } from '@/lib/customer-activity';
import { getPersonalizedRecommendations } from '@/lib/recommendations';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: content.cartPage.title,
  description: content.cartDrawer.subtitle,
};

const COMPLETE_THE_LOOK_HEADING = 'Complete your space';

export default async function CartPage() {
  const [customer, anonSessionId] = await Promise.all([
    getCustomerSession(),
    getOrReadAnonSessionId(),
  ]);
  const recommendations = await getPersonalizedRecommendations({
    customerId: customer?.id ?? null,
    anonSessionId,
    limit: 4,
  });

  return (
    <div className="bg-[#f7f4ec] py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <CartPageClient />

        {recommendations.length > 0 ? (
          <RecommendedProductsStrip
            limit={4}
            initialItems={recommendations.map((rec) => ({
              product: rec.product,
              reason: rec.reason,
            }))}
            heading={COMPLETE_THE_LOOK_HEADING}
          />
        ) : null}
      </div>
    </div>
  );
}
