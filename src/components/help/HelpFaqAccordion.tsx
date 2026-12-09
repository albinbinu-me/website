'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { content } from '@/content/site';

export function HelpFaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <div className="divide-y divide-[#eae5d9] rounded-2xl border border-[#eae5d9] bg-white">
      {content.helpPage.faqs.map((faq, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={faq.q} className="px-6 py-4 sm:px-7">
            <button
              type="button"
              onClick={() => setOpenIndex((prev) => (prev === idx ? -1 : idx))}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 py-1 text-left"
            >
              <span className="font-serif text-lg font-medium text-[#1e1b16] sm:text-xl">
                {faq.q}
              </span>
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#eae5d9] bg-[#f7f4ec] text-[#1e1b16]">
                {isOpen ? (
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </span>
            </button>
            {isOpen ? (
              <p className="mt-2 pb-2 pr-10 text-sm leading-relaxed text-[#6b655b]">{faq.a}</p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
