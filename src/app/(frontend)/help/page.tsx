import type { Metadata } from 'next';
import Link from 'next/link';
import { HelpFaqAccordion } from '@/components/help/HelpFaqAccordion';
import { content } from '@/content/site';

export const revalidate = 300;

export const metadata: Metadata = {
  title: content.helpPage.title,
  description: content.helpPage.subtitle,
};

export default function HelpPage() {
  return (
    <div className="bg-[#f7f4ec] py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a44a1d]">
            {content.helpPage.eyebrow}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1e1b16] sm:text-5xl">
            {content.helpPage.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#6b655b] sm:text-base">
            {content.helpPage.subtitle}
          </p>
        </div>

        <div className="mt-10">
          <HelpFaqAccordion />
        </div>

        <div id="returns" className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {content.helpPage.cards.map((card) => (
            <article
              key={card.id}
              id={card.id}
              className="flex flex-col justify-between rounded-2xl border border-[#eae5d9] bg-white p-6"
            >
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#1e1b16]">{card.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#6b655b]">{card.description}</p>
              </div>
              <Link
                href={card.href}
                className="mt-5 inline-block text-xs font-semibold text-[#a44a1d] hover:underline"
              >
                {card.ctaLabel}
              </Link>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
