import { content } from '@/content/site';

export function buildWhatsAppUrl(message: string): string {
  const digits = content.contact.whatsappDigits.replace(/\D/g, '');
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function buildProductWhatsAppUrl(productName: string, productSlug: string): string {
  const productUrl = `${content.brand.domain}/products/${productSlug}`;
  const message = [
    content.productDetail.whatsappMessageIntro,
    `${content.productDetail.whatsappMessageProductPrefix} ${productName}`,
    `${content.productDetail.whatsappMessageUrlPrefix} ${productUrl}`,
    content.productDetail.whatsappMessageClosing,
  ].join('\n');

  return buildWhatsAppUrl(message);
}

export function buildShortlistWhatsAppUrl(
  items: Array<{ name: string; slug: string; price?: number }>,
): string {
  const lines = [
    content.shortlistDrawer.whatsappMessageHeader,
    ...items.map((item, idx) => {
      const priceText = typeof item.price === 'number' ? ` (${formatInrPrice(item.price)})` : '';
      return `${idx + 1}. ${item.name}${priceText} — ${content.brand.domain}/products/${item.slug}`;
    }),
    content.productDetail.whatsappMessageClosing,
  ];
  return buildWhatsAppUrl(lines.join('\n'));
}

export function formatInrPrice(amount: number): string {
  return `${content.productCard.currencySymbol}${amount.toLocaleString('en-IN')}`;
}
