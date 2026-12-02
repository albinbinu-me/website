import { CheckCircle2, MessageCircle, Ruler, Store } from 'lucide-react';
import { content } from '@/content/site';

const ICONS = [Store, CheckCircle2, MessageCircle, Ruler];

export function ShopHighlightsStrip() {
  return (
    <section className="border-y border-[#eceae4] bg-[#faf9f6] py-5">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-[#e6e3dc]">
          {content.home.shopHighlights.map((item, idx) => {
            const Icon = ICONS[idx] ?? Store;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 lg:px-5 first:lg:pl-0 last:lg:pr-0"
              >
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#9a7b16]" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-semibold text-[#1d1d1f]">{item.title}</h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#6e6e73]">{item.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
