import { CategorySection } from '@/components/home/CategorySection';
import { FeaturedProductsSection } from '@/components/home/FeaturedProductsSection';
import { HeroSlider } from '@/components/home/HeroSlider';
import { OffersSection } from '@/components/home/OffersSection';
import { ShowroomSection } from '@/components/home/ShowroomSection';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import {
  getActiveOffersFromCms,
  getCategoriesFromCms,
  getHeroSlidesFromCms,
  getProductsFromCms,
  getShowroomFromCms,
} from '@/lib/cms';

export const revalidate = 180;

export default async function HomePage() {
  const [slides, categories, offers, products, showroom] = await Promise.all([
    getHeroSlidesFromCms(),
    getCategoriesFromCms(),
    getActiveOffersFromCms(),
    getProductsFromCms(),
    getShowroomFromCms(),
  ]);

  return (
    <>
      <HeroSlider slides={slides} />
      <ScrollReveal>
        <CategorySection categories={categories} />
      </ScrollReveal>
      <ScrollReveal>
        <FeaturedProductsSection products={products} />
      </ScrollReveal>
      <ScrollReveal>
        <OffersSection offers={offers} />
      </ScrollReveal>
      <ScrollReveal>
        <ShowroomSection showroom={showroom} />
      </ScrollReveal>
    </>
  );
}
