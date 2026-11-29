import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProductsCatalogClient } from '@/components/products/ProductsCatalogClient';
import { content } from '@/content/site';
import { getCategoriesFromCms, getProductsFromCms } from '@/lib/cms';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: content.seo.pages.products.title,
  description: content.seo.pages.products.description,
};

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([getProductsFromCms(), getCategoriesFromCms()]);

  return (
    <div className="bg-white py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7b16]">
            {content.productsPage.eyebrow}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl">
            {content.productsPage.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#6e6e73] sm:text-base">
            {content.productsPage.subtitle}
          </p>
        </div>

        <Suspense fallback={null}>
          <ProductsCatalogClient products={products} categories={categories} />
        </Suspense>
      </div>
    </div>
  );
}
