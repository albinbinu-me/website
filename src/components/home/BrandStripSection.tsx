import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { content, type SampleBrand } from '@/content/site';

interface BrandStripSectionProps {
  brands?: SampleBrand[];
}

const BRAND_PASTELS = [
  'bg-[#faf4ee] border-[#efe0ce]',
  'bg-[#f4f7fa] border-[#dde6f0]',
  'bg-[#f2f7f4] border-[#dcebe1]',
  'bg-[#f7f4fa] border-[#e7dff0]',
  'bg-[#f5f5f7] border-[#e5e5ea]',
];

export function BrandStripSection({ brands = [...content.brands] }: BrandStripSectionProps) {
  return (
    <section className="border-t border-[#e8e8ed] bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
              {content.home.brandsEyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#1d1d1f] sm:text-3xl">
              {content.home.brandsTitle}
            </h2>
            <p className="mt-1 text-xs text-[#6e6e73] sm:text-sm">{content.home.brandsSubtitle}</p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d1d1f] hover:text-[#9a7b16] sm:text-sm"
          >
            <span>{content.home.categoriesViewAll}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {brands.map((brand, idx) => {
            const tone =
              BRAND_PASTELS[idx % BRAND_PASTELS.length] ?? 'bg-[#f5f5f7] border-[#e5e5ea]';
            return (
              <Link
                key={brand.slug}
                href={`/products?q=${encodeURIComponent(brand.name)}`}
                className={`group flex flex-col justify-between rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${tone}`}
              >
                <div>
                  <span className="text-base font-bold tracking-tight text-[#1d1d1f]">
                    {brand.name}
                  </span>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6e6e73]">{brand.tagline}</p>
                </div>

                <span className="mt-5 inline-flex w-fit items-center gap-1 rounded-full border border-[#1d1d1f]/20 bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#1d1d1f] transition-colors group-hover:bg-[#1d1d1f] group-hover:text-white">
                  <span>{content.home.curatedCtaLabel}</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
