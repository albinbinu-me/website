'use client';

import Image from 'next/image';
import { useState } from 'react';
import { X } from 'lucide-react';
import { content, type GalleryItem } from '@/content/site';

export function GalleryClient() {
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [activePhoto, setActivePhoto] = useState<GalleryItem | null>(null);

  const categories = Array.from(new Set(content.galleryPage.items.map((item) => item.category)));
  const filtered = selectedCategory
    ? content.galleryPage.items.filter((item) => item.category === selectedCategory)
    : content.galleryPage.items;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory('')}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            selectedCategory === ''
              ? 'bg-[#1e1b16] text-white'
              : 'border border-[#eae5d9] bg-white text-[#1e1b16] hover:bg-[#efe9db]'
          }`}
        >
          {content.galleryPage.allFilterLabel}
        </button>
        {categories.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#1e1b16] text-white'
                  : 'border border-[#eae5d9] bg-white text-[#1e1b16] hover:bg-[#efe9db]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActivePhoto(item)}
            className="group overflow-hidden rounded-3xl border border-[#eae5d9] bg-white text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-[#f1ecdf]">
              <Image
                src={item.image}
                alt={item.imageAlt}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#a44a1d]">
                {item.category}
              </p>
              <h2 className="mt-1 font-serif text-lg font-semibold text-[#1e1b16]">{item.title}</h2>
            </div>
          </button>
        ))}
      </div>

      {activePhoto ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={() => setActivePhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1b16]/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl overflow-hidden rounded-3xl bg-[#f7f4ec] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setActivePhoto(null)}
              aria-label={content.galleryPage.closeLightboxLabel}
              className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1e1b16] shadow-sm hover:bg-[#efe9db]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="relative aspect-[4/3] w-full bg-[#f1ecdf]">
              <Image
                src={activePhoto.image}
                alt={activePhoto.imageAlt}
                fill
                className="object-contain"
              />
            </div>
            <div className="bg-white p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#a44a1d]">
                {activePhoto.category}
              </p>
              <h3 className="mt-1 font-serif text-xl font-semibold text-[#1e1b16]">
                {activePhoto.title}
              </h3>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
