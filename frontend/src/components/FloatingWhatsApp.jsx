import React from 'react';
import { MessageCircle } from 'lucide-react';
import { content } from '../content/site';
import { buildWhatsAppUrl } from '../utils/currency';

const FloatingWhatsApp = () => {
  const url = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={content.floatingWhatsapp.ariaLabel}
      className="fixed bottom-5 right-5 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-[#1e1b16] px-4 text-xs font-semibold text-white shadow-[0_14px_34px_-10px_rgba(30,27,22,0.5)] transition-transform hover:scale-105 hover:bg-[#343d32]"
    >
      <MessageCircle className="h-4 w-4 text-[#f5c518]" aria-hidden="true" />
      <span className="hidden sm:inline">{content.floatingWhatsapp.buttonLabel}</span>
    </a>
  );
};

export default FloatingWhatsApp;
