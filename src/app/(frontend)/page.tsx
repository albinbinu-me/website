import { BrandStripSection } from '@/components/home/BrandStripSection';
import { CategorySection } from '@/components/home/CategorySection';
import { CuratedCollectionsStrip } from '@/components/home/CuratedCollectionsStrip';
import { FeaturedProductsSection } from '@/components/home/FeaturedProductsSection';
import { HeroSlider } from '@/components/home/HeroSlider';
import { OffersSection } from '@/components/home/OffersSection';
import { ShopHighlightsStrip } from '@/components/home/ShopHighlightsStrip';
import { ShowroomSection } from '@/components/home/ShowroomSection';
import {
  getActiveOffersFromCms,
  getBrandsFromCms,
  getCategoriesFromCms,
  getHeroSlidesFromCms,
  getProductsFromCms,
  getShowroomFromCms,
} from '@/lib/cms';

export const revalidate = 180;

export default async function HomePage() {
  const [slides, categories, offers, products, showroom, brands] = await Promise.all([
    getHeroSlidesFromCms(),
    getCategoriesFromCms(),
    getActiveOffersFromCms(),
    getProductsFromCms(),
    getShowroomFromCms(),
    getBrandsFromCms(),
  ]);

  return (
    <>
      <HeroSlider slides={slides} />
      <CategorySection categories={categories} />
      <OffersSection offers={offers} />
      <CuratedCollectionsStrip />
      <FeaturedProductsSection products={products} />
      <ShopHighlightsStrip />
      <ShowroomSection showroom={showroom} />
      <BrandStripSection brands={brands} />
    </>
  );
}
