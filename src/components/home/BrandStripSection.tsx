import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { content, type SampleBrand } from '@/content/site';

interface BrandStripSectionProps {
  brands?: SampleBrand[];
}

export function BrandStripSection({ brands = [...content.brands] }: BrandStripSectionProps) {
  return (
    <section className="border-t border-[#e8e8ed] bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
              {content.home.brandsEyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#1d1d1f] sm:text-3xl">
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
          {brands.map((brand) => (
            <Link
              key={brand.slug}
              href={`/products?q=${encodeURIComponent(brand.name)}`}
              className="group flex flex-col justify-between rounded-xl border border-[#e6e3dc] bg-[#f8f7f4] p-5 shadow-[0_4px_16px_rgba(0,0,0,0.05)] transition-all duration-300 hover:-translate-y-1 hover:border-[#c9a227]/60 hover:bg-white hover:shadow-[0_14px_28px_rgba(0,0,0,0.12)]"
            >
              <div>
                <h3 className="text-base font-semibold tracking-tight text-[#1d1d1f]">
                  {brand.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6e6e73]">{brand.tagline}</p>
              </div>

              <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#1d1d1f] transition-transform group-hover:translate-x-0.5 group-hover:text-[#9a7b16]">
                <span>{content.home.curatedCtaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
