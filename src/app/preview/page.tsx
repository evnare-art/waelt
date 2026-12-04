import WaeltHeroSlider from '@/components/home/WaeltHeroSlider';
import WaeltPromoBento from '@/components/home/WaeltPromoBento';
import WelcomeCouponBanner from '@/components/home/WelcomeCouponBanner';
import TrustBar from '@/components/home/TrustBar';
import CategoryExplorer from '@/components/home/CategoryExplorer';
import PromoProductsSection from '@/components/home/PromoProductsSection';
import FeaturedProductTabs from '@/components/home/FeaturedProductTabs';
import BrandShowcase from '@/components/home/BrandShowcase';
import HeatingGuideBlogs from '@/components/home/HeatingGuideBlogs';
import BestDeals from '@/components/home/BestDeals';
import BestSeller from '@/components/home/BestSeller';
import LatestBlogs from '@/components/home/LatestBlogs';
import Newsletter from '@/components/home/Newsletter';
import PromoBanners from '@/components/home/PromoBanners';
import ProductGrid from '@/components/home/ProductGrid';
import FullWidthBanner from '@/components/home/FullWidthBanner';
import { SectionConfig } from '@/app/admin/(dashboard)/landing/LandingForm';
import PreviewSectionWrapper from '@/components/admin/PreviewSectionWrapper';
import { getSettings } from '@/actions/settings';
import { getHomepageCatalogData } from '@/lib/homepageData';
import prisma from '@/lib/prisma';
import { getLocale } from 'next-intl/server';

export const dynamic = 'force-dynamic';

export default async function PreviewPage() {
  const locale = await getLocale();
  const [draftLayoutSetting, catalogData] = await Promise.all([
    prisma.setting.findUnique({ where: { key: 'PREVIEW_LAYOUT_DRAFT' } }),
    getHomepageCatalogData(locale),
  ]);

  const { explorerCategories, brandItems, promoProducts, featuredProducts } = catalogData;
  const layoutCookieStr = draftLayoutSetting?.value || '';

  let layout: SectionConfig[] = [];
  if (layoutCookieStr) {
    try {
      layout = JSON.parse(layoutCookieStr);
    } catch (e) {
      console.error(e);
    }
  } else {
    const settings = await getSettings();
    if (settings.HOMEPAGE_LAYOUT) {
      try {
        layout = JSON.parse(settings.HOMEPAGE_LAYOUT);
      } catch (e) {
        console.error(e);
      }
    }
  }

  const activeSections = layout.filter((s) => s.enabled);
  const hasExplicitWelcomeCoupon = layout.some(
    (s) => s.type === 'WelcomeCouponBanner' || s.type === 'WaeltPromoBento'
  );

  const renderSection = (section: SectionConfig) => {
    let content = null;
    switch (section.type) {
      case 'Hero':
        content = (
          <div>
            <WaeltHeroSlider config={section.settings} isPreview={true} sectionId={section.id} />
            <TrustBar />
            {!hasExplicitWelcomeCoupon && section.settings?.hideDefaultWelcomeCoupon !== true && (
              <WelcomeCouponBanner />
            )}
          </div>
        );
        break;
      case 'WaeltPromoBento':
        content = <WaeltPromoBento config={section.settings} />;
        break;
      case 'WelcomeCouponBanner':
        content = <WelcomeCouponBanner config={section.settings} />;
        break;
      case 'CategoryExplorer':
        content = <CategoryExplorer categories={explorerCategories} />;
        break;
      case 'PromoProductsSection':
        content = <PromoProductsSection initialProducts={promoProducts} />;
        break;
      case 'FeaturedProductTabs':
        content = <FeaturedProductTabs initialProducts={featuredProducts} />;
        break;
      case 'BrandShowcase':
        content = <BrandShowcase brands={brandItems} />;
        break;
      case 'HeatingGuideBlogs':
        content = <HeatingGuideBlogs />;
        break;
      case 'BestDeals':
        content = <BestDeals config={section.settings} />;
        break;
      case 'BestSeller':
        content = <BestSeller config={section.settings} />;
        break;
      case 'LatestBlogs':
        content = <LatestBlogs config={section.settings} />;
        break;
      case 'Newsletter':
        content = <Newsletter config={section.settings} />;
        break;
      case 'PromoBanners':
        content = <PromoBanners config={section.settings} />;
        break;
      case 'ProductGrid':
        content = <ProductGrid config={section.settings} />;
        break;
      case 'FullWidthBanner':
        content = <FullWidthBanner config={section.settings} />;
        break;
      default:
        return null;
    }

    return (
      <PreviewSectionWrapper
        key={section.id}
        sectionId={section.id}
        sectionName={section.name || section.type}
      >
        {content}
      </PreviewSectionWrapper>
    );
  };

  return (
    <div className="min-h-screen bg-white">
      <main>
        {activeSections.length > 0 ? (
          activeSections.map(renderSection)
        ) : (
          <div className="flex items-center justify-center h-64 text-gray-500">
            Aucune section active.
          </div>
        )}
      </main>
    </div>
  );
}
