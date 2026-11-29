import { CheckCircle2, MessageCircle, Ruler, Store } from 'lucide-react';
import { content } from '@/content/site';

const ICONS = [Store, CheckCircle2, MessageCircle, Ruler];

export function ShopHighlightsStrip() {
  return (
    <section className="border-t border-[#f0f0f3] bg-[#fbfbfd] py-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {content.home.shopHighlights.map((item, idx) => {
            const Icon = ICONS[idx] ?? Store;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-2xl border border-[#e8e8ed] bg-white p-4"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f5f5f7] text-[#9a7b16]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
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
