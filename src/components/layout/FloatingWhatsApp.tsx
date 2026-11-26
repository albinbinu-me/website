import { MessageCircle } from 'lucide-react';
import { content } from '@/content/site';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export function FloatingWhatsApp() {
  const whatsappUrl = buildWhatsAppUrl(content.floatingWhatsapp.defaultMessage);

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={content.floatingWhatsapp.ariaLabel}
      className="group fixed bottom-5 right-5 z-50 inline-flex h-13 items-center gap-2.5 rounded-full bg-[#15803d] px-4 text-sm font-semibold text-white shadow-lg ring-1 ring-black/10 transition-all hover:scale-105 hover:bg-[#166534] focus:outline-none focus:ring-2 focus:ring-[#15803d] focus:ring-offset-2 sm:bottom-6 sm:right-6"
    >
      <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">{content.floatingWhatsapp.tooltip}</span>
    </a>
  );
}
