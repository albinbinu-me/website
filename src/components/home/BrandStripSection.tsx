import Link from 'next/link';
import { content, type SampleBrand } from '@/content/site';

interface BrandStripSectionProps {
  brands?: SampleBrand[];
}

export function BrandStripSection({ brands = [...content.brands] }: BrandStripSectionProps) {
  return (
    <section className="border-t border-[#e8e8ed] bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
            {content.home.brandsEyebrow}
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1d1d1f] sm:text-3xl">
            {content.home.brandsTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-[#6e6e73] sm:text-base">
            {content.home.brandsSubtitle}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {brands.map((brand) => (
            <Link
              key={brand.slug}
              href={`/products?q=${encodeURIComponent(brand.name)}`}
              className="flex flex-col items-center justify-center rounded-2xl border border-[#e8e8ed] bg-[#f5f5f7] px-5 py-6 text-center transition-all hover:-translate-y-0.5 hover:border-[#d2d2d7] hover:bg-white hover:shadow-xs"
            >
              <span className="text-base font-semibold tracking-tight text-[#1d1d1f]">
                {brand.name}
              </span>
              <span className="mt-1 text-xs text-[#6e6e73]">{brand.tagline}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
