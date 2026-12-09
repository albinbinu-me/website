import type { Metadata } from 'next';
import { GalleryClient } from '@/components/gallery/GalleryClient';
import { content } from '@/content/site';

export const revalidate = 180;

export const metadata: Metadata = {
  title: content.seo.pages.gallery.title,
  description: content.seo.pages.gallery.description,
};

export default function GalleryPage() {
  return (
    <div className="bg-[#f7f4ec] py-10 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 border-b border-[#eae5d9] pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a44a1d]">
            {content.galleryPage.eyebrow}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1e1b16] sm:text-5xl">
            {content.galleryPage.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#6b655b] sm:text-base">
            {content.galleryPage.subtitle}
          </p>
        </div>

        <GalleryClient />
      </div>
    </div>
  );
}
