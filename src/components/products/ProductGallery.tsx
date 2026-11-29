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
    <div className="space-y-4">
      <div className="relative aspect-square overflow-hidden rounded-3xl border border-[#e8e8ed] bg-[#f5f5f7]">
        <Image
          src={current.url}
          alt={current.alt}
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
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
                className={`relative aspect-square overflow-hidden rounded-2xl border transition-all ${
                  active
                    ? 'border-[#1d1d1f] ring-2 ring-[#1d1d1f]'
                    : 'border-[#e8e8ed] opacity-75 hover:opacity-100'
                }`}
              >
                <Image src={img.url} alt={img.alt} fill className="object-cover" />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
