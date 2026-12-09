import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { content } from '@/content/site';

export const revalidate = 180;

export const metadata: Metadata = {
  title: content.seo.pages.about.title,
  description: content.seo.pages.about.description,
};

export default function AboutPage() {
  return (
    <div className="bg-[#f7f4ec] py-10 sm:py-16">
      <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-[#eae5d9] bg-[#efe9db] p-8 sm:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a44a1d]">
            {content.aboutPage.eyebrow}
          </p>
          <h1 className="mt-3 max-w-3xl font-serif text-3xl font-semibold tracking-tight text-[#1e1b16] sm:text-5xl sm:leading-[1.1]">
            {content.aboutPage.title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#6b655b] sm:text-lg">
            {content.aboutPage.lead}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/products"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#a44a1d] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#8d3e17]"
            >
              <span>{content.home.featuredViewAll}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-11 items-center rounded-full border border-[#1e1b16] bg-white px-6 text-xs font-semibold text-[#1e1b16] transition-colors hover:bg-[#f7f4ec]"
            >
              {content.home.showroomContactCta}
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#1e1b16] sm:text-3xl">
              {content.aboutPage.storyHeading}
            </h2>
            {content.aboutPage.storyParagraphs.map((paragraph) => (
              <p key={paragraph} className="text-base leading-relaxed text-[#6b655b]">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-6">
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-[#eae5d9] bg-[#f1ecdf]">
              <Image
                src="/images/products/buddha-sandstone-gold.jpg"
                alt={content.home.showroomInteriorAlt}
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover"
              />
            </div>
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-[#eae5d9] bg-[#f1ecdf]">
              <Image
                src="/images/products/vase-grey-gold.jpg"
                alt={content.home.showroomExteriorAlt}
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        <section className="border-t border-[#eae5d9] pt-12">
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#1e1b16] sm:text-3xl">
            {content.aboutPage.valuesHeading}
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {content.aboutPage.values.map((val) => (
              <div key={val.title} className="rounded-3xl border border-[#eae5d9] bg-white p-7">
                <h3 className="font-serif text-xl font-semibold text-[#1e1b16]">{val.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6b655b]">{val.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-[#eae5d9] pt-12">
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#1e1b16] sm:text-3xl">
            {content.aboutPage.photosHeading}
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-[#eae5d9] bg-[#f1ecdf]">
              <Image
                src={content.home.showroomExteriorImage}
                alt={content.home.showroomExteriorAlt}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-[#eae5d9] bg-[#f1ecdf]">
              <Image
                src={content.home.showroomInteriorImage}
                alt={content.home.showroomInteriorAlt}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
