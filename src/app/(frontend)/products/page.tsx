import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProductsCatalogClient } from '@/components/products/ProductsCatalogClient';
import { content } from '@/content/site';
import { getCategoriesFromCms, getProductsFromCms } from '@/lib/cms';

export const revalidate = 180;

export const metadata: Metadata = {
  title: content.seo.pages.products.title,
  description: content.seo.pages.products.description,
};

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([getProductsFromCms(), getCategoriesFromCms()]);

  return (
    <div className="bg-[#f7f4ec] pb-16 pt-6 sm:pb-20 sm:pt-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Suspense fallback={null}>
          <ProductsCatalogClient products={products} categories={categories} />
        </Suspense>
      </div>
    </div>
  );
}
