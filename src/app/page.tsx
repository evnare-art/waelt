import WaeltHeroSlider from '@/components/home/WaeltHeroSlider';
import WaeltPromoBento from '@/components/home/WaeltPromoBento';
import WelcomeCouponBanner from '@/components/home/WelcomeCouponBanner';
import TrustBar from '@/components/home/TrustBar';
import CategoryExplorer from '@/components/home/CategoryExplorer';
import PromoProductsSection from '@/components/home/PromoProductsSection';
import FeaturedProductTabs from '@/components/home/FeaturedProductTabs';
import BrandShowcase from '@/components/home/BrandShowcase';
import HeatingGuideBlogs from '@/components/home/HeatingGuideBlogs';
import Newsletter from '@/components/home/Newsletter';
import PromoBanners from '@/components/home/PromoBanners';
import FullWidthBanner from '@/components/home/FullWidthBanner';
import { getHomepageCatalogData } from '@/lib/homepageData';
import { SectionConfig } from '@/app/admin/(dashboard)/landing/LandingForm';
import { getLocale } from 'next-intl/server';

export const dynamic = 'force-dynamic';

const DEFAULT_LAYOUT: SectionConfig[] = [
  { id: 'sec_1', type: 'Hero', name: 'Slider Hero & Réassurance', enabled: true, settings: {} },
  { id: 'sec_promo_bento', type: 'WaeltPromoBento', name: 'Mosaïque Promo & Code Bienvenue', enabled: true, settings: {} },
  { id: 'sec_categories', type: 'CategoryExplorer', name: 'Explorer par Catégorie', enabled: true, settings: {} },
  { id: 'sec_promos', type: 'PromoProductsSection', name: 'Articles en Promotion', enabled: true, settings: {} },
  { id: 'sec_featured', type: 'FeaturedProductTabs', name: 'Produits en Vedette', enabled: true, settings: {} },
  { id: 'sec_brands', type: 'BrandShowcase', name: 'Nos Grandes Marques', enabled: true, settings: {} },
  { id: 'sec_blogs', type: 'HeatingGuideBlogs', name: "Guides d'Achat & Conseils Tech", enabled: true, settings: {} },
  { id: 'sec_newsletter', type: 'Newsletter', name: 'Newsletter', enabled: true, settings: {} },
];

export default async function Home() {
  const locale = await getLocale();
  const [settings, catalogData] = await Promise.all([
    import('@/lib/cache').then((m) => m.getCachedSettings()),
    getHomepageCatalogData(locale),
  ]);

  const { explorerCategories, brandItems, promoProducts, featuredProducts } = catalogData;

  let layout: SectionConfig[] = DEFAULT_LAYOUT;
  try {
    if (settings.HOMEPAGE_LAYOUT) {
      layout = JSON.parse(settings.HOMEPAGE_LAYOUT);
    }
  } catch (e) {
    console.error('Failed to parse HOMEPAGE_LAYOUT', e);
  }

  const activeSections = layout.filter((s) => s.enabled);
  const hasExplicitWelcomeCoupon = layout.some(
    (s) => s.type === 'WelcomeCouponBanner' || s.type === 'WaeltPromoBento'
  );

  const renderSection = (section: SectionConfig) => {
    switch (section.type) {
      case 'Hero':
        return (
          <div key={section.id}>
            <WaeltHeroSlider config={section.settings} />
            <TrustBar />
            {!hasExplicitWelcomeCoupon && section.settings?.hideDefaultWelcomeCoupon !== true && (
              <WelcomeCouponBanner />
            )}
          </div>
        );
      case 'WaeltPromoBento':
        return <WaeltPromoBento key={section.id} config={section.settings} />;
      case 'WelcomeCouponBanner':
        return <WelcomeCouponBanner key={section.id} config={section.settings} />;
      case 'CategoryExplorer':
        return <CategoryExplorer key={section.id} categories={explorerCategories} />;
      case 'PromoProductsSection':
        return <PromoProductsSection key={section.id} initialProducts={promoProducts} />;
      case 'FeaturedProductTabs':
      case 'BestDeals':
      case 'ProductGrid':
        return <FeaturedProductTabs key={section.id} initialProducts={featuredProducts} />;
      case 'BrandShowcase':
        return <BrandShowcase key={section.id} brands={brandItems} />;
      case 'HeatingGuideBlogs':
      case 'LatestBlogs':
        return <HeatingGuideBlogs key={section.id} />;
      case 'Newsletter':
        return <Newsletter key={section.id} config={section.settings} />;
      case 'PromoBanners':
        return <PromoBanners key={section.id} config={section.settings} />;
      case 'FullWidthBanner':
        return <FullWidthBanner key={section.id} config={section.settings} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <main>{activeSections.map(renderSection)}</main>
    </div>
  );
}
