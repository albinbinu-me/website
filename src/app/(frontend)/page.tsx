import { BrandStripSection } from '@/components/home/BrandStripSection';
import { CategorySection } from '@/components/home/CategorySection';
import { FeaturedProductsSection } from '@/components/home/FeaturedProductsSection';
import { HeroSlider } from '@/components/home/HeroSlider';
import { OffersSection } from '@/components/home/OffersSection';
import { ShowroomSection } from '@/components/home/ShowroomSection';
import {
  getActiveOffersFromCms,
  getBrandsFromCms,
  getCategoriesFromCms,
  getHeroSlidesFromCms,
  getProductsFromCms,
  getShowroomFromCms,
} from '@/lib/cms';

export const revalidate = 3600;

export default async function HomePage() {
  const [slides, categories, offers, products, showroom, brands] = await Promise.all([
    getHeroSlidesFromCms(),
    getCategoriesFromCms(),
    getActiveOffersFromCms(),
    getProductsFromCms({ featuredOnly: true }),
    getShowroomFromCms(),
    getBrandsFromCms(),
  ]);

  return (
    <>
      <HeroSlider slides={slides} />
      <CategorySection categories={categories} />
      <OffersSection offers={offers} />
      <FeaturedProductsSection products={products} />
      <ShowroomSection showroom={showroom} />
      <BrandStripSection brands={brands} />
    </>
  );
}
