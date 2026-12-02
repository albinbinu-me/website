import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { content } from '@/content/site';
import '../(frontend)/globals.css';

export const metadata: Metadata = {
  title: content.adminPortal.title,
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f] antialiased">{children}</body>
    </html>
  );
}
