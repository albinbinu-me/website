import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { content } from '@/content/site';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(content.brand.domain),
  title: {
    default: content.seo.defaultTitle,
    template: content.seo.titleTemplate,
  },
  description: content.seo.defaultDescription,
  keywords: [...content.seo.keywords],
  openGraph: {
    title: content.seo.defaultTitle,
    description: content.seo.defaultDescription,
    url: content.brand.domain,
    siteName: content.brand.name,
    locale: 'en_IN',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-[#1d1d1f] antialiased">{children}</body>
    </html>
  );
}
