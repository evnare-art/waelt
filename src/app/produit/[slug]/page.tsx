import prisma from '@/lib/prisma';
import { notFound, permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import ProductPageClient from '@/components/product/ProductPageClient';
import Price from '@/components/Price';
import ProductReviews from '@/components/product/ProductReviews';
import { createClient } from '@/utils/supabase/server';
import { getTranslations, getLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { safeJsonLd } from '@/lib/security';
import { localizeProduct, localizeCategoryName, localizeProductTitle } from '@/lib/catalogTranslation';
import {
  CURRENCY_COOKIE_NAME,
  normalizeCurrency,
  resolveChfToEurRate,
  convertFromChf,
} from '@/lib/currency';

import { Metadata } from 'next';

import { getCachedProductBySlug, getCachedSettings, getCachedRelatedProducts } from '@/lib/cache';
import { getCategoryCanonicalPath } from '@/lib/categories';
import { SITE_URL } from '@/lib/site';
import { localizePath, buildHreflangLanguages } from '@/lib/i18nRouting';
import { decodeHtmlEntities } from '@/lib/text';
import { formatSeoPrice, resolveProductSeoMetadata } from '@/lib/productSeo';
import Image from "next/image";

function stripHtmlToText(html?: string | null): string {
  if (!html) return '';
  return decodeHtmlEntities(html.replace(/<[^>]*>?/gm, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  
  const [rawProduct, locale, t, settingsMap] = await Promise.all([
    getCachedProductBySlug(slug),
    getLocale(),
    getTranslations('Product'),
    getCachedSettings(),
  ]);
  
  const storeName = process.env.NEXT_PUBLIC_STORE_NAME || "WÄLTI SHOP";

  if (!rawProduct) {
    return {
      title: `${t('not_found')} - ${storeName}`,
    };
  }

  let rawCurrencyCookie: string | undefined;
  try {
    const cookieStore = await cookies();
    rawCurrencyCookie = cookieStore.get(CURRENCY_COOKIE_NAME)?.value;
  } catch {
    rawCurrencyCookie = undefined;
  }
  const activeCurrency = normalizeCurrency(rawCurrencyCookie || settingsMap.currency || 'CHF');
  const chfToEurRate = resolveChfToEurRate(settingsMap.CHF_TO_EUR_RATE);
  const convertedPrice = convertFromChf(rawProduct.price, activeCurrency, chfToEurRate);
  const formattedPrice = formatSeoPrice(convertedPrice, activeCurrency);

  const product = localizeProduct(rawProduct, locale);
  const rawPath = `/produit/${product.slug}`;
  const localizedPath = localizePath(rawPath, locale);
  const isDe = locale === 'de';

  const { metaTitle, metaDescription: metaDesc } = resolveProductSeoMetadata({
    product,
    locale,
    storeName,
    formattedPrice,
  });

  return {
    title: metaTitle,
    description: metaDesc,
    alternates: {
      canonical: localizedPath,
      languages: buildHreflangLanguages(rawPath),
    },
    openGraph: {
      title: metaTitle,
      description: metaDesc,
      url: `${SITE_URL}${localizedPath}`,
      siteName: storeName,
      locale: isDe ? 'de_CH' : 'fr_CH',
      type: 'website',
      images: product.images?.[0] ? [{ url: product.images[0], alt: product.title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: metaTitle,
      description: metaDesc,
      images: product.images?.[0] ? [product.images[0]] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  
  const [rawProduct, locale] = await Promise.all([
    getCachedProductBySlug(slug),
    getLocale(),
  ]);

  if (!rawProduct) {
    return notFound();
  }

  // SEO Fallback: If URL slug differs from canonical product slug (e.g. without numeric suffix), 308 redirect
  if (slug !== rawProduct.slug) {
    permanentRedirect(localizePath(`/produit/${rawProduct.slug}`, locale));
  }

  const t = await getTranslations('Product');

  const product = localizeProduct(rawProduct, locale);

  const settingsMap = await getCachedSettings();
  const enableBuyNow = settingsMap.ENABLE_BUY_NOW_BUTTON === 'true';
  const pickShippingLine = (val: string | undefined, fallback: string) => {
    if (!val || locale === 'de' || /Portugal|continental|plataforma|Devolu/i.test(val)) {
      return fallback;
    }
    return val;
  };
  const shippingInfo = [
    pickShippingLine(settingsMap.SHIPPING_INFO_1, t('shipping_1')),
    pickShippingLine(settingsMap.SHIPPING_INFO_2, t('shipping_2')),
    pickShippingLine(settingsMap.SHIPPING_INFO_3, t('shipping_3')),
    pickShippingLine(settingsMap.SHIPPING_INFO_4, t('shipping_4')),
  ];

  // Related products (same category)
  const categoryIds = (product as any).categories?.map((c: any) => c.id) || [];
  const rawRelatedProducts = await getCachedRelatedProducts(categoryIds, product.id);
  const relatedProducts = rawRelatedProducts.map((rp: any) => ({
    ...rp,
    title: localizeProductTitle(rp.title, locale),
    categories: (rp.categories || []).map((c: any) => ({
      ...c,
      name: localizeCategoryName(c.name, c.slug, locale),
    })),
  }));

  // Lowest shipping rate for CH / DE (default)
  const ptZone = await prisma.shippingZone.findFirst({
    where: { name: { in: ['SUISSE', 'CH', 'Suisse', 'ALLEMAGNE', 'DE'] }, isActive: true },
    include: { methods: { where: { isActive: true }, orderBy: { rate: 'asc' } } }
  });
  const lowestShippingRate = ptZone?.methods?.[0]?.rate ?? 0;

  // Canonical category path for SEO
  const primaryCat = (product as any).categories?.[0];
  const primaryCatPath = primaryCat ? await getCategoryCanonicalPath(primaryCat.id) : null;
  const resolvedPrimaryCatPath = primaryCat
    ? localizePath(primaryCatPath || `/${primaryCat.slug || primaryCat.id}`, locale)
    : localizePath('/shop', locale);
  const productLocalizedPath = localizePath(`/produit/${product.slug}`, locale);
  const productCanonicalUrl = `${SITE_URL}${productLocalizedPath}`;

  // Check if logged in
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const isLoggedIn = !!user;

  const storeName = process.env.NEXT_PUBLIC_STORE_NAME || 'WÄLTI SHOP';
  let rawCurrencyCookie: string | undefined;
  try {
    const cookieStore = await cookies();
    rawCurrencyCookie = cookieStore.get(CURRENCY_COOKIE_NAME)?.value;
  } catch {
    rawCurrencyCookie = undefined;
  }
  const activeCurrency = normalizeCurrency(rawCurrencyCookie || settingsMap.currency || 'CHF');
  const chfToEurRate = resolveChfToEurRate(settingsMap.CHF_TO_EUR_RATE);
  const storeCurrency = activeCurrency;

  const reviews = (product as any).reviews || [];
  const avgRating = reviews.length > 0
    ? reviews.reduce((acc: number, curr: any) => acc + curr.rating, 0) / reviews.length
    : 0;
  const priceValidUntil = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const isInStock = product.stock === null || product.stock === undefined || product.stock > 0;

  const schemaJson: any = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    image: product.images || [],
    description: stripHtmlToText(product.description) || stripHtmlToText(product.shortDescription) || undefined,
    sku: product.id.split('-')[0].toUpperCase(),
    offers: {
      '@type': 'Offer',
      url: productCanonicalUrl,
      priceCurrency: storeCurrency,
      price: convertFromChf(product.price, activeCurrency, chfToEurRate),
      priceValidUntil,
      itemCondition: 'https://schema.org/NewCondition',
      availability: isInStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: storeName
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: ['CH', 'DE'],
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 14,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: 'https://schema.org/FreeReturn'
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: convertFromChf(lowestShippingRate, activeCurrency, chfToEurRate),
          currency: storeCurrency
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: ['CH', 'DE']
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 0,
            maxValue: 1,
            unitCode: 'd'
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: 3,
            maxValue: 5,
            unitCode: 'd'
          }
        }
      }
    }
  };

  if (reviews.length > 0) {
    schemaJson.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: avgRating.toFixed(1),
      reviewCount: reviews.length,
    };
    schemaJson.review = reviews.map((r: any) => ({
      '@type': 'Review',
      reviewRating: {
        '@type': 'Rating',
        ratingValue: r.rating,
      },
      author: {
        '@type': 'Person',
        name: r.reviewerName || t('default_customer'),
      },
      reviewBody: r.comment || '',
      datePublished: r.createdAt ? new Date(r.createdAt).toISOString().split('T')[0] : undefined,
    }));
  }

  if ((product as any).brand) {
    schemaJson.brand = {
      '@type': 'Brand',
      name: (product as any).brand.name
    };
  }

  if ((product as any).gtin) {
    schemaJson.gtin = (product as any).gtin;
  }

  return (
    <div className="min-h-screen bg-white font-sans text-gray-900 flex flex-col">
      
      <main className="flex-grow pb-28 lg:pb-20">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd(schemaJson)
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd({
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: t('home'),
                  item: `${SITE_URL}${localizePath('/', locale)}`,
                },
                ...(primaryCat ? [{
                  '@type': 'ListItem',
                  position: 2,
                  name: primaryCat.name,
                  item: `${SITE_URL}${resolvedPrimaryCatPath}`,
                }] : []),
                {
                  '@type': 'ListItem',
                  position: primaryCat ? 3 : 2,
                  name: product.title,
                  item: productCanonicalUrl,
                },
              ],
            })
          }}
        />
        {/* Breadcrumb */}
        <div className="bg-gray-50 border-b border-gray-200 mb-4 sm:mb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm text-gray-500 flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <Link href={localizePath('/', locale)} className="hover:text-red-600 transition">{t('home')}</Link>
            <span className="text-gray-300">/</span>
            {primaryCat ? (
              <Link 
                href={resolvedPrimaryCatPath}
                className="hover:text-red-600 transition"
              >
                {primaryCat.name}
              </Link>
            ) : (
              <span>{t('category')}</span>
            )}
            <span className="text-gray-300">/</span>
            <span className="text-gray-900 font-medium truncate max-w-[200px] sm:max-w-none">{product.title}</span>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 sm:py-10">
          <div id="cart-notification-portal"></div>
          <div className="flex flex-col lg:flex-row gap-12">
            <ProductPageClient
              product={product as any}
              enableBuyNow={enableBuyNow}
              storeName={storeName}
              shippingInfo={shippingInfo}
              contactSlug={settingsMap.CONTACT_SLUG || 'contact'}
              translations={{
                sku: t('sku'),
                categories: t('categories'),
                tags: t('tags'),
                sold: t('sold'),
                customer_reviews: t('customer_reviews', { count: (product as any).reviews?.length || 0 }),
                uncategorized: t('uncategorized'),
                brand: t('brand'),
                gtin_label: t('gtin_label')
              }}
            />
          </div>

          {/* Tabs Section (Description & Reviews) */}
          <ProductReviews 
            productId={product.id}
            productTitle={product.title}
            reviews={(product as any).reviews || []}
            description={product.description}
            isLoggedIn={isLoggedIn}
          />

          {/* Related Products Section */}
          <div className="mt-20">
            <div className="border-b border-gray-200 pb-4 mb-8">
              <h2 className="text-xl font-bold text-gray-900">{t('related_products')}</h2>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.length > 0 ? (
                relatedProducts.map(rp => (
                  <Link href={localizePath(`/produit/${rp.slug}`, locale)} key={rp.id} className="group border border-gray-200 rounded-lg p-4 bg-white hover:shadow-md transition flex flex-col">
                    <div className="relative h-48 w-full flex items-center justify-center mb-4">
                      {rp.images && rp.images[0] ? (
                        <Image width={800} height={800} src={rp.images[0]} alt={rp.title} title={rp.title} className="max-h-full max-w-full object-contain group-hover:scale-105 transition duration-500" />
                      ) : (
                        <div className="text-6xl text-gray-300">🛍️</div>
                      )}
                    </div>
                    <div className="mt-auto">
                      <p className="text-xs text-blue-500 font-semibold mb-1">{rp.categories && rp.categories.length > 0 ? rp.categories[0].name : t('general')}</p>
                      <h3 className="text-sm font-medium text-gray-900 line-clamp-2 mb-2 group-hover:text-orange-600 transition">{rp.title}</h3>
                      <Price amount={rp.price} className="font-bold text-red-600" />
                    </div>
                  </Link>
                ))
              ) : (
                <p className="text-gray-500 text-sm">{t('no_related_products')}</p>
              )}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
