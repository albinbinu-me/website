import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { content } from '@/content/site';

const DARK_GRADIENTS = [
  'from-[#111113] via-[#1f1b24] to-[#2c2135]',
  'from-[#111113] via-[#172022] to-[#1a332b]',
  'from-[#111113] via-[#231f17] to-[#3a2d13]',
  'from-[#111113] via-[#142029] to-[#183044]',
  'from-[#111113] via-[#241a18] to-[#3a221d]',
  'from-[#111113] via-[#182219] to-[#213a25]',
];

export function CuratedCollectionsStrip() {
  return (
    <section className="border-t border-[#e8e8ed] bg-white py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
              {content.home.curatedEyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#1d1d1f] sm:text-3xl">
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
          {content.home.curatedCollections.map((item, idx) => {
            const gradient = DARK_GRADIENTS[idx % DARK_GRADIENTS.length];
            return (
              <Link
                key={item.slug}
                href={`/products?category=${item.slug}`}
                className={`group flex flex-col justify-between rounded-2xl bg-gradient-to-br p-5 text-white shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${gradient}`}
              >
                <div>
                  <span className="inline-flex rounded-full bg-[#f5c518] px-2.5 py-0.5 text-[10px] font-bold text-[#111113]">
                    {item.badge}
                  </span>
                  <h3 className="mt-3 text-base font-bold tracking-tight">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/75">{item.subtitle}</p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#f5c518] transition-transform group-hover:translate-x-0.5">
                  <span>{content.home.curatedCtaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
