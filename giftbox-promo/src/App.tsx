import { PromoNavbar } from './components/PromoNavbar';
import { HeroGiftBoxSection } from './components/HeroGiftBoxSection';
import { FeaturedProductsSection } from './components/FeaturedProductsSection';
import { InteractiveGiftBoxSection } from './components/InteractiveGiftBoxSection';
import { PromoOffersSection } from './components/PromoOffersSection';
import { EditorialGallerySection } from './components/EditorialGallerySection';
import { FinalPromoBanner } from './components/FinalPromoBanner';

export default function App() {
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#590820] text-[#14433D]">
      <PromoNavbar />
      <main>
        <HeroGiftBoxSection />
        <FeaturedProductsSection />
        <InteractiveGiftBoxSection />
        <PromoOffersSection />
        <EditorialGallerySection />
        <FinalPromoBanner />
      </main>
    </div>
  );
}

