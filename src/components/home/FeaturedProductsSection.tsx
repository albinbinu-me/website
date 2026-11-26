import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ProductCard } from '@/components/products/ProductCard';
import { content } from '@/content/site';
import { sampleProducts, type ProductItem } from '@/data/sample-catalog';

interface FeaturedProductsSectionProps {
  products?: ProductItem[];
}

export function FeaturedProductsSection({ products }: FeaturedProductsSectionProps) {
  const featuredProducts = (products ?? sampleProducts.filter((item) => item.featured)).slice(0, 8);

  return (
    <section className="border-t border-[#e8e8ed] bg-white py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
              {content.home.featuredEyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1d1d1f] sm:text-3xl">
              {content.home.featuredTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#6e6e73] sm:text-base">
              {content.home.featuredSubtitle}
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#1d1d1f] transition-colors hover:text-[#9a7b16]"
          >
            <span>{content.home.featuredViewAll}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
