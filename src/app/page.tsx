import Image from 'next/image';
import { content } from '@/content/site';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 py-20 text-center">
      <div className="mb-8 overflow-hidden rounded-2xl bg-[#111113] p-4 shadow-sm">
        <Image
          src={content.brand.logoPath}
          alt={content.brand.logoAlt}
          width={140}
          height={140}
          priority
        />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6e6e73]">
        {content.brand.tagline}
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight text-[#1d1d1f] sm:text-5xl">
        {content.brand.name}
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#6e6e73]">
        {content.home.showroomSubtitle}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {content.categories.map((category) => (
          <span
            key={category.slug}
            className="rounded-full border border-[#d2d2d7] bg-[#f5f5f7] px-4 py-1.5 text-sm font-medium text-[#1d1d1f]"
          >
            {category.name}
          </span>
        ))}
      </div>
    </main>
  );
}
