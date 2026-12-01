'use client';

import { useEffect, useState } from 'react';
import { ArrowUp, MessageCircle } from 'lucide-react';
import { content } from '@/content/site';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export function FloatingWhatsApp() {
  const [showTop, setShowTop] = useState(false);
  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 360);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5 sm:bottom-6 sm:right-6">
      {showTop ? (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={content.floatingWhatsapp.backToTopLabel}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] shadow-md transition-transform hover:scale-105 hover:bg-[#f5f5f7]"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={content.floatingWhatsapp.ariaLabel}
        className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#15803d] px-4 text-sm font-semibold text-white shadow-lg ring-1 ring-black/10 transition-all hover:scale-105 hover:bg-[#166534] focus:outline-none focus:ring-2 focus:ring-[#15803d] focus:ring-offset-2"
      >
        <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">{content.floatingWhatsapp.tooltip}</span>
      </a>
    </div>
  );
}
