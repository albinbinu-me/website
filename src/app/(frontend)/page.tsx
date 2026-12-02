import { BrandStripSection } from '@/components/home/BrandStripSection';
import { CategorySection } from '@/components/home/CategorySection';
import { CuratedCollectionsStrip } from '@/components/home/CuratedCollectionsStrip';
import { FeaturedProductsSection } from '@/components/home/FeaturedProductsSection';
import { HeroSlider } from '@/components/home/HeroSlider';
import { OffersSection } from '@/components/home/OffersSection';
import { ShopHighlightsStrip } from '@/components/home/ShopHighlightsStrip';
import { ShowroomSection } from '@/components/home/ShowroomSection';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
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
      <ScrollReveal>
        <CategorySection categories={categories} />
      </ScrollReveal>
      <ScrollReveal>
        <OffersSection offers={offers} />
      </ScrollReveal>
      <ScrollReveal>
        <CuratedCollectionsStrip />
      </ScrollReveal>
      <ScrollReveal>
        <FeaturedProductsSection products={products} />
      </ScrollReveal>
      <ScrollReveal>
        <ShopHighlightsStrip />
      </ScrollReveal>
      <ScrollReveal>
        <ShowroomSection showroom={showroom} />
      </ScrollReveal>
      <ScrollReveal>
        <BrandStripSection brands={brands} />
      </ScrollReveal>
    </>
  );
}
