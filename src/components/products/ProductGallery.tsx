'use client';

import Image from 'next/image';
import { useState } from 'react';
import { content } from '@/content/site';

interface GalleryImage {
  url: string;
  alt: string;
}

export function ProductGallery({ images }: { images: GalleryImage[] }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const current = images[selectedIndex] ?? images[0];

  if (!current) {
    return null;
  }

  return (
    <div className="space-y-4 lg:sticky lg:top-28">
      <div className="relative aspect-square overflow-hidden rounded-3xl border border-[#eae5d9] bg-[#f1ecdf]">
        <Image
          src={current.url}
          alt={current.alt}
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover transition-transform duration-500 hover:scale-[1.03]"
          priority
        />
      </div>

      {images.length > 1 ? (
        <div className="grid grid-cols-4 gap-3">
          {images.map((img, idx) => {
            const active = idx === selectedIndex;
            const label = `${content.productDetail.thumbnailSelectPrefix} ${idx + 1}`;
            return (
              <button
                key={`${img.url}-${idx}`}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                aria-label={label}
                aria-pressed={active}
                className={`relative aspect-square overflow-hidden rounded-2xl border bg-[#f1ecdf] transition-all ${
                  active
                    ? 'border-[#1e1b16] ring-2 ring-[#1e1b16]'
                    : 'border-[#eae5d9] opacity-75 hover:border-[#a44a1d]/50 hover:opacity-100'
                }`}
              >
                <Image src={img.url} alt={img.alt} fill sizes="120px" className="object-cover" />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
