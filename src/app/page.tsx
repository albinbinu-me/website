import { BrandStripSection } from '@/components/home/BrandStripSection';
import { CategorySection } from '@/components/home/CategorySection';
import { FeaturedProductsSection } from '@/components/home/FeaturedProductsSection';
import { HeroSlider } from '@/components/home/HeroSlider';
import { OffersSection } from '@/components/home/OffersSection';
import { ShowroomSection } from '@/components/home/ShowroomSection';

export default function HomePage() {
  return (
    <>
      <HeroSlider />
      <CategorySection />
      <OffersSection />
      <FeaturedProductsSection />
      <ShowroomSection />
      <BrandStripSection />
    </>
  );
}
