import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AutoRefresh } from '@/components/layout/AutoRefresh';
import { CustomerAuthModal } from '@/components/auth/CustomerAuthModal';
import { CustomerAuthProvider } from '@/components/auth/CustomerAuthProvider';
import { FloatingWhatsApp } from '@/components/layout/FloatingWhatsApp';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CartDrawer } from '@/components/products/CartDrawer';
import { CartProvider } from '@/components/products/CartProvider';
import { ShortlistDrawer } from '@/components/products/ShortlistDrawer';
import { ShortlistProvider } from '@/components/products/ShortlistProvider';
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
    <html lang="en" data-scroll-behavior="smooth">
      <body className="flex min-h-screen flex-col bg-white text-[#1d1d1f] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[#1d1d1f] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          {content.nav.skipToContent}
        </a>
        <CustomerAuthProvider>
          <ShortlistProvider>
            <CartProvider>
              <SiteHeader />
              <main id="main-content" className="flex-1">
                {children}
              </main>
              <SiteFooter />
              <ShortlistDrawer />
              <CartDrawer />
              <CustomerAuthModal />
              <FloatingWhatsApp />
            </CartProvider>
          </ShortlistProvider>
        </CustomerAuthProvider>
        <AutoRefresh />
      </body>
    </html>
  );
}
