import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { content } from '@/content/site';

export function CuratedCollectionsStrip() {
  return (
    <section className="border-t border-[#e8e8ed] bg-white py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
              {content.home.curatedEyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#1d1d1f] sm:text-3xl">
              {content.home.curatedTitle}
            </h2>
            <p className="mt-1 text-xs text-[#6e6e73] sm:text-sm">{content.home.curatedSubtitle}</p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d1d1f] hover:text-[#9a7b16] sm:text-sm"
          >
            <span>{content.home.featuredViewAll}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {content.home.curatedCollections.map((item) => (
            <Link
              key={item.slug}
              href={`/products?category=${item.slug}`}
              className="group flex flex-col justify-between rounded-xl border border-[#e6e3dc] bg-[#f7f5f0] p-5 transition-colors hover:border-[#c9a227] hover:bg-[#f2efe8]"
            >
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a6d14]">
                  {item.badge}
                </p>
                <h3 className="mt-2 text-base font-semibold tracking-tight text-[#1d1d1f]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52525b]">{item.subtitle}</p>
              </div>

              <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#1d1d1f] transition-transform group-hover:translate-x-0.5 group-hover:text-[#8a6d14]">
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
