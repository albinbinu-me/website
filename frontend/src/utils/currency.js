import { content } from '../content/site';

/**
 * Formats an INR monetary amount cleanly with commas.
 */
export function formatInrPrice(amount) {
  const num = Number(amount) || 0;
  const hasDecimals = Math.round(num * 100) % 100 !== 0;
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Builds a WhatsApp enquiry link for Mall of Decor.
 */
export function buildWhatsAppUrl(message) {
  const digits = String(content.contact.whatsappDigits || '918714170666').replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildProductWhatsAppUrl(productName, productId) {
  const lines = [
    content.productDetail.whatsappMessageIntro,
    `${content.productDetail.whatsappMessageProductPrefix} ${productName}`,
    `${content.productDetail.whatsappMessageUrlPrefix} ${content.brand.domain}/product/${productId}`,
    content.productDetail.whatsappMessageClosing,
  ];
  return buildWhatsAppUrl(lines.join('\n'));
}
