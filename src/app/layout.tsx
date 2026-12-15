import type { Metadata } from "next";
import { Inter, Great_Vibes } from "next/font/google";
import "./globals.css";
import prisma from "@/lib/prisma";
import CurrencyProvider from "@/components/CurrencyProvider";
import { defaultCurrencyOptions } from "@/lib/formatPrice";
import DeferredWidgets from "@/components/layout/DeferredWidgets";
import StoreLayout from "@/components/layout/StoreLayout";
import ThemeProvider from "@/components/layout/ThemeProvider";
import ZoomController from "@/components/layout/ZoomController";
import GoogleAnalytics from '@/components/layout/GoogleAnalytics';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getLocale, getTranslations } from 'next-intl/server';
import { cookies, headers } from 'next/headers';
import { PostHogProvider } from '@/components/providers/PostHogProvider';
import { Toaster } from 'react-hot-toast';
import { getCachedSettings, getCachedCategoriesTree, getCachedProductCounts } from '@/lib/cache';
import { safeJsonLd } from '@/lib/security';
import { SITE_URL } from '@/lib/site';
import { isExcludedFromLocaleRouting, localizePath, buildHreflangLanguages } from '@/lib/i18nRouting';
import {
  CURRENCY_COOKIE_NAME,
  normalizeCurrency,
  resolveChfToEurRate,
} from '@/lib/currency';
import {
  localizeCategoryName,
  localizeFooterColumn,
  localizeNavLabel,
  localizeStorefrontSetting,
  normalizeStoreUrl,
} from '@/lib/catalogTranslation';
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const greatVibes = Great_Vibes({
  weight: "400",
  variable: "--font-script",
  subsets: ["latin"],
});

const storeName = process.env.NEXT_PUBLIC_STORE_NAME || "WÄLTI SHOP";

export async function generateMetadata(): Promise<Metadata> {
  let rawPathname = '/';
  try {
    const headersList = await headers();
    rawPathname = headersList.get('x-pathname') || '/';
  } catch {
    rawPathname = '/';
  }

  const [settingsDb, locale] = await Promise.all([
    prisma.setting.findMany({
      where: { key: { in: ['FAVICON_IMAGE', 'HOME_META_TITLE', 'HOME_META_DESCRIPTION', 'HEADER_LOGO_IMAGE', 'GOOGLE_SITE_VERIFICATION'] } }
    }),
    getLocale(),
  ]);
  
  const settingsMap = settingsDb.reduce((acc, s) => ({ ...acc, [s.key]: s.value }), {} as Record<string, string>);
  const faviconUrl = settingsMap['FAVICON_IMAGE'];
  const title = settingsMap['HOME_META_TITLE'] || `${storeName} | High-Tech Suisse`;
  const defaultDesc =
    locale === 'de'
      ? 'Entdecken Sie unsere große Auswahl an Smartphones, Smartwatches, Laptops und Tablets zu besten Preisen in der Schweiz.'
      : 'Découvrez notre vaste sélection de smartphones, montres connectées, ordinateurs portables et tablettes aux meilleurs prix en Suisse.';
  const description = settingsMap['HOME_META_DESCRIPTION'] || defaultDesc;
  const ogImage = settingsMap['HEADER_LOGO_IMAGE'] || '/logo.jpg';

  const baseUrl = SITE_URL;

  return {
    metadataBase: new URL(baseUrl),
    title: title,
    description: description,
    alternates: !isExcludedFromLocaleRouting(rawPathname)
      ? {
          canonical: localizePath(rawPathname, locale),
          languages: buildHreflangLanguages(rawPathname),
        }
      : undefined,
    openGraph: {
      title: title,
      description: description,
      url: baseUrl,
      siteName: storeName,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${storeName} preview`,
        }
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: [ogImage],
    },
    icons: faviconUrl ? {
      icon: [
        { url: faviconUrl },
        { url: faviconUrl, type: 'image/png' },
        { url: faviconUrl, type: 'image/x-icon' },
      ],
      shortcut: [faviconUrl],
      apple: [
        { url: faviconUrl },
      ],
    } : undefined,
    verification: settingsMap['GOOGLE_SITE_VERIFICATION'] ? {
      google: settingsMap['GOOGLE_SITE_VERIFICATION']
    } : undefined
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [messages, locale, tHeader, tFooter, tCommon] = await Promise.all([
    getMessages(),
    getLocale(),
    getTranslations('Header'),
    getTranslations('Footer'),
    getTranslations('Common'),
  ]);
  
  let userRole: 'ADMIN' | 'CUSTOMER' | null = null;
  
  const settingsMap = await getCachedSettings();
  
  const currencyOptions = {
    currencySymbol: settingsMap.currencySymbol || defaultCurrencyOptions.currencySymbol,
    currencyPosition: (settingsMap.currencyPosition as any) || defaultCurrencyOptions.currencyPosition,
    thousandSeparator: settingsMap.thousandSeparator !== undefined ? settingsMap.thousandSeparator : defaultCurrencyOptions.thousandSeparator,
    decimalSeparator: settingsMap.decimalSeparator || defaultCurrencyOptions.decimalSeparator,
    taxIncludedInPrice: settingsMap.TAX_INCLUDED_IN_PRICE === 'true',
    defaultVatRate: Number(settingsMap.DEFAULT_VAT_RATE) || 20,
  };

  let rawCurrencyCookie: string | undefined;
  try {
    const cookieStore = await cookies();
    rawCurrencyCookie = cookieStore.get(CURRENCY_COOKIE_NAME)?.value;
  } catch {
    rawCurrencyCookie = undefined;
  }
  const activeCurrency = normalizeCurrency(rawCurrencyCookie || settingsMap.currency);
  const chfToEurRate = resolveChfToEurRate(settingsMap.CHF_TO_EUR_RATE);
  const contactSlug = settingsMap.CONTACT_SLUG || 'contact';
  const defaultMenuLinks = [
    { label: tHeader('nav_home'), url: localizePath('/', locale) },
    { label: tHeader('nav_shop'), url: localizePath('/shop', locale) },
    { label: tHeader('nav_returns'), url: localizePath('/politique-de-retour-et-remboursement', locale) },
    { label: tHeader('nav_shipping'), url: localizePath('/politique-dexpedition', locale) },
    { label: tHeader('nav_contact'), url: localizePath(`/${contactSlug}`, locale) },
  ];

  let menuLinks = defaultMenuLinks;
  try {
    if (settingsMap.HEADER_MENU_LINKS) {
      const parsedMenu = JSON.parse(settingsMap.HEADER_MENU_LINKS);
      if (Array.isArray(parsedMenu)) {
        menuLinks = parsedMenu.map((item: any) => {
          const normalizedUrl = normalizeStoreUrl(item.url || '/');
          return {
            url: localizePath(normalizedUrl, locale),
            label: localizeNavLabel(item.label || '', normalizedUrl, locale),
          };
        });
      }
    }
  } catch (e) {
    console.error("Erreur parsing HEADER_MENU_LINKS", e);
  }
  
  const defaultFooterColumns = [
    {
      title: tFooter('info_assistance'),
      links: [
        { label: tFooter('return_policy'), url: localizePath('/politique-de-retour-et-remboursement', locale) },
        { label: tFooter('shipping_policy'), url: localizePath('/politique-dexpedition', locale) },
        { label: tFooter('contact_us'), url: localizePath(`/${contactSlug}`, locale) },
      ],
    },
    {
      title: tFooter('my_account'),
      links: [
        { label: tHeader('nav_shop'), url: localizePath('/shop', locale) },
        { label: tFooter('checkout'), url: localizePath('/checkout', locale) },
      ],
    },
  ];
  let footerColumns = defaultFooterColumns;
  try {
    if (settingsMap.FOOTER_COLUMNS) {
      const parsedCols = JSON.parse(settingsMap.FOOTER_COLUMNS);
      if (Array.isArray(parsedCols)) {
        footerColumns = parsedCols.map((col: any) => {
          const localizedCol = localizeFooterColumn(col, locale);
          return {
            ...localizedCol,
            links: (localizedCol.links || []).map((link: any) => ({
              ...link,
              url: localizePath(link.url || '/', locale),
            })),
          };
        });
      }
    }
  } catch (e) {}

  const defaultTopBarLinks = [
    { label: tHeader('track_order'), icon: 'truck', url: localizePath('/order-tracking', locale) },
  ];
  let topBarLinks = defaultTopBarLinks;
  try {
    if (settingsMap.TOP_BAR_LINKS) {
      topBarLinks = JSON.parse(settingsMap.TOP_BAR_LINKS);
    }
  } catch (e) {}

  // Remove Store location and ensure Order Tracking is localized
  topBarLinks = (topBarLinks || [])
    .filter((link: any) => !link.label?.toLowerCase().includes('store') && !link.url?.includes('store-locator'))
    .map((link: any) => {
      const localizedUrl = localizePath(link.url || '/', locale);
      if (link.label?.toLowerCase().includes('order') || link.label?.toLowerCase().includes('track') || link.label?.toLowerCase().includes('rastrear') || link.label?.toLowerCase().includes('suivre') || link.url?.includes('order-tracking')) {
        return { ...link, url: localizedUrl, label: tHeader('track_order') };
      }
      return { ...link, url: localizedUrl, label: localizeNavLabel(link.label || '', link.url, locale) };
    });

  const [{ newCount: newProductsCount, hotCount: hotProductsCount, saleCount: saleProductsCount }, rawCategoriesTree] = await Promise.all([
    getCachedProductCounts(),
    getCachedCategoriesTree(),
  ]);

  const localizedCategories = rawCategoriesTree.map((cat) => ({
    ...cat,
    name: localizeCategoryName(cat.name, cat.slug, locale),
  }));

  const storeName = process.env.NEXT_PUBLIC_STORE_NAME || "WÄLTI SHOP";

  const rawFooterCopyright = settingsMap.FOOTER_COPYRIGHT || '';
  const cleanFooterCopyright = rawFooterCopyright
    ? localizeStorefrontSetting('FOOTER_COPYRIGHT', rawFooterCopyright, locale)
    : tFooter('default_copyright');

  const rawMobileAboutDesc = settingsMap.MOBILE_ABOUT_DESC || '';
  const cleanMobileAboutDesc =
    rawMobileAboutDesc && !/biomassa|aquecimento|portugal/i.test(rawMobileAboutDesc) && locale !== 'de'
      ? rawMobileAboutDesc
      : tFooter('default_description');

  const rawAnnouncement = settingsMap.HEADER_ANNOUNCEMENT_TEXT || settingsMap.HEADER_ANNOUNCEMENT || '';
  const cleanAnnouncement = rawAnnouncement
    ? localizeStorefrontSetting('HEADER_ANNOUNCEMENT', rawAnnouncement, locale)
    : tHeader('default_announcement');

  const rawSearchPlaceholder = settingsMap.SEARCH_PLACEHOLDER || '';
  const cleanSearchPlaceholder = rawSearchPlaceholder
    ? localizeStorefrontSetting('SEARCH_PLACEHOLDER', rawSearchPlaceholder, locale)
    : tHeader('default_search_placeholder');

  const rawFooterDescription = settingsMap.FOOTER_DESCRIPTION || '';
  const cleanFooterDescription = rawFooterDescription
    ? localizeStorefrontSetting('FOOTER_DESCRIPTION', rawFooterDescription, locale)
    : tFooter('default_description');

  const rawNewsletterText = settingsMap.FOOTER_NEWSLETTER_TEXT || '';
  const cleanNewsletterText = rawNewsletterText
    ? localizeStorefrontSetting('FOOTER_NEWSLETTER_TEXT', rawNewsletterText, locale)
    : tFooter('default_newsletter_text');

  const storeSettings = {
    announcement: cleanAnnouncement,
    logoImage: settingsMap.HEADER_LOGO_IMAGE && settingsMap.HEADER_LOGO_IMAGE !== '/logo.png' ? settingsMap.HEADER_LOGO_IMAGE : '',
    supportPhone: settingsMap.FOOTER_SUPPORT_PHONE ?? settingsMap.HEADER_SUPPORT_PHONE ?? '+41 44 000 00 00',
    supportEmail: settingsMap.FOOTER_SUPPORT_EMAIL ?? settingsMap.HEADER_SUPPORT_EMAIL ?? 'info@waeltishop.com',
    menuLinks: menuLinks,
    topBarLinks: topBarLinks,
    loginText: settingsMap.LOGIN_TEXT,
    myAccountText: settingsMap.MY_ACCOUNT_TEXT,
    adminDashboardText: settingsMap.ADMIN_DASHBOARD_TEXT,
    topBarBgColor: settingsMap.TOP_BAR_BG_COLOR || '#ffffff',
    topBarTextColor: settingsMap.TOP_BAR_TEXT_COLOR || '#4b5563',
    footerBgColor: settingsMap.FOOTER_BG_COLOR || '#1C1917',
    footerTextColor: settingsMap.FOOTER_TEXT_COLOR || '#d1d5db',
    footerHeadingColor: settingsMap.FOOTER_HEADING_COLOR || '#ffffff',
    footerAddress1: settingsMap.FOOTER_ADDRESS_1 ?? 'Steinstrasse 52, 8106 Adlikon b. Regensdorf',
    footerAddress2: settingsMap.FOOTER_ADDRESS_2 ?? tHeader('default_announcement'),
    footerLocationsTitle: settingsMap.FOOTER_LOCATIONS_TITLE || (locale === 'de' ? 'Liefergebiet' : 'Zone de livraison'),
    footerNewsletterTitle: settingsMap.FOOTER_NEWSLETTER_TITLE && locale !== 'de' ? settingsMap.FOOTER_NEWSLETTER_TITLE : tFooter('default_newsletter_title'),
    footerNewsletterText: cleanNewsletterText,
    footerNewsletterPlaceholder: settingsMap.FOOTER_NEWSLETTER_PLACEHOLDER && locale !== 'de' ? settingsMap.FOOTER_NEWSLETTER_PLACEHOLDER : tFooter('default_newsletter_placeholder'),
    footerCallUsText: settingsMap.FOOTER_CALL_US_TEXT || tFooter('call_us'),
    footerCopyright: cleanFooterCopyright,
    footerSocialFacebook: settingsMap.FOOTER_SOCIAL_FACEBOOK || '#',
    footerSocialTwitter: settingsMap.FOOTER_SOCIAL_TWITTER || '#',
    footerSocialInstagram: settingsMap.FOOTER_SOCIAL_INSTAGRAM || '#',
    footerSocialLinkedin: settingsMap.FOOTER_SOCIAL_LINKEDIN || '#',
    footerColumns: footerColumns,
    footerLogoImage: settingsMap.FOOTER_LOGO_IMAGE || '',
    footerDescription: cleanFooterDescription,
    footerShowAddress: settingsMap.FOOTER_SHOW_ADDRESS !== 'false',
    footerShowEmail: settingsMap.FOOTER_SHOW_EMAIL !== 'false',
    footerShowPhone: settingsMap.FOOTER_SHOW_PHONE !== 'false',
    footerPaymentAmex: settingsMap.FOOTER_PAYMENT_AMEX !== 'false',
    footerPaymentApplePay: settingsMap.FOOTER_PAYMENT_APPLE_PAY !== 'false',
    footerPaymentGooglePay: settingsMap.FOOTER_PAYMENT_GOOGLE_PAY !== 'false',
    footerPaymentMastercard: settingsMap.FOOTER_PAYMENT_MASTERCARD !== 'false',
    footerPaymentVisa: settingsMap.FOOTER_PAYMENT_VISA !== 'false',
    footerPaymentOpay: settingsMap.FOOTER_PAYMENT_OPAY !== 'false',
    categories: localizedCategories,
    maintenanceMode: settingsMap.MAINTENANCE_MODE === 'true',
    maintenanceTitle: locale === 'de' ? 'Shop im Wartungsmodus' : (settingsMap.MAINTENANCE_TITLE || 'Boutique en maintenance'),
    maintenanceMessage: locale === 'de' ? 'Wir aktualisieren gerade unseren Katalog. Wir sind gleich wieder zurück!' : (settingsMap.MAINTENANCE_MESSAGE || 'Nous mettons à jour notre catalogue. Nous revenons très vite !'),
    maintenanceImage: settingsMap.MAINTENANCE_IMAGE || '',
    searchBorderColor: settingsMap.SEARCH_BORDER_COLOR || '#d1d5db',
    searchPlaceholder: cleanSearchPlaceholder,
    searchBtnText: settingsMap.SEARCH_BTN_TEXT || tHeader('search_button'),
    searchBtnBgColor: settingsMap.SEARCH_BTN_BG_COLOR || '#c2410c',
    searchBtnTextColor: settingsMap.SEARCH_BTN_TEXT_COLOR || '#111827',
    showNew: newProductsCount > 0,
    showHot: hotProductsCount >= 3,
    showSale: saleProductsCount > 0,
    mobileAboutTitle: settingsMap.MOBILE_ABOUT_TITLE || 'WÄLTI SHOP',
    mobileAboutDesc: cleanMobileAboutDesc,
    mobileMenuLinks: (() => {
      try {
        if (settingsMap.MOBILE_MENU_LINKS) {
          const parsed = JSON.parse(settingsMap.MOBILE_MENU_LINKS);
          if (Array.isArray(parsed)) {
            return parsed.map((l: any) => {
              const u = normalizeStoreUrl(l.url || '/');
              return { url: localizePath(u, locale), label: localizeNavLabel(l.label || '', u, locale) };
            });
          }
        }
        return menuLinks;
      } catch {
        return menuLinks;
      }
    })(),
    mobileContactAddress: (
      (settingsMap.MOBILE_CONTACT_ADDRESS && !settingsMap.MOBILE_CONTACT_ADDRESS.includes('123 Main'))
        ? settingsMap.MOBILE_CONTACT_ADDRESS.trim()
        : (settingsMap.FOOTER_ADDRESS_1?.trim() || settingsMap.CONTACT_ADDRESS?.trim() || '')
    ),
    mobileContactPhone: (
      (settingsMap.MOBILE_CONTACT_PHONE && !settingsMap.MOBILE_CONTACT_PHONE.includes('123 456') && !settingsMap.MOBILE_CONTACT_PHONE.includes('253 000'))
        ? settingsMap.MOBILE_CONTACT_PHONE.trim()
        : (settingsMap.FOOTER_SUPPORT_PHONE?.trim() || settingsMap.HEADER_SUPPORT_PHONE?.trim() || settingsMap.CONTACT_PHONE?.trim() || '')
    ),
    mobileContactEmail: (
      (settingsMap.MOBILE_CONTACT_EMAIL && !settingsMap.MOBILE_CONTACT_EMAIL.includes('example.com'))
        ? settingsMap.MOBILE_CONTACT_EMAIL.trim()
        : (settingsMap.FOOTER_SUPPORT_EMAIL?.trim() || settingsMap.HEADER_SUPPORT_EMAIL?.trim() || settingsMap.CONTACT_EMAIL_DISPLAY?.trim() || '')
    ),
    mobileContactWebsite: settingsMap.MOBILE_CONTACT_WEBSITE && !settingsMap.MOBILE_CONTACT_WEBSITE.includes('example.com')
      ? settingsMap.MOBILE_CONTACT_WEBSITE
      : '',
    mobileHeaderBorderColor: settingsMap.MOBILE_HEADER_BORDER_COLOR || '#d1d5db',
    allCategoriesBgColor: settingsMap.ALL_CATEGORIES_BG_COLOR || '#111827', // text-gray-900 by default
    allCategoriesTextColor: settingsMap.ALL_CATEGORIES_TEXT_COLOR || '#ffffff', // text-white
    contactSlug: contactSlug,
  };

  const rawFont = settingsMap.GLOBAL_FONT_FAMILY || 'Inter';
  const globalFont = /^[A-Za-z0-9 \-]{1,50}$/.test(rawFont) ? rawFont : 'Inter';
  const fontUrl = `https://fonts.googleapis.com/css2?family=${globalFont.replace(/ /g, '+')}:wght@300;400;500;600;700;800&display=swap`;

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${greatVibes.variable} h-full antialiased`}
    >
      <head>
        <link rel="alternate" type="application/rss+xml" title={`${storeName} - Blog RSS`} href="/rss.xml" />
        {settingsMap.FAVICON_IMAGE && (
          <>
            <link rel="icon" href={settingsMap.FAVICON_IMAGE} />
            <link rel="shortcut icon" href={settingsMap.FAVICON_IMAGE} />
            <link rel="apple-touch-icon" href={settingsMap.FAVICON_IMAGE} />
          </>
        )}
        {globalFont !== 'Inter' && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link href={fontUrl} rel="stylesheet" />
            <style>{`
              :root {
                --font-inter: '${globalFont}', sans-serif;
              }
              body, .font-sans {
                font-family: '${globalFont}', sans-serif !important;
              }
            `}</style>
          </>
        )}
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd({
              "@context": "https://schema.org",
              "@type": "LocalBusiness",
              "name": storeName,
              "image": settingsMap.HEADER_LOGO_IMAGE || '/logo.jpg',
              "url": SITE_URL,
              "telephone": settingsMap.FOOTER_SUPPORT_PHONE ?? settingsMap.HEADER_SUPPORT_PHONE,
              "email": settingsMap.FOOTER_SUPPORT_EMAIL ?? settingsMap.HEADER_SUPPORT_EMAIL ?? "info@waeltishop.com",
              "address": {
                "@type": "PostalAddress",
                "streetAddress": settingsMap.FOOTER_ADDRESS_1 || "Steinstrasse 52",
                "postalCode": "8106",
                "addressLocality": "Adlikon b. Regensdorf",
                "addressCountry": settingsMap.STORE_COUNTRY || "CH"
              },
              "description": tFooter('default_description')
            })
          }}
        />
        <ThemeProvider themeColor={settingsMap.THEME_COLOR || '#c2410c'} />
        <ZoomController />
        <NextIntlClientProvider messages={messages} locale={locale} key={locale}>
          <PostHogProvider>
            <CurrencyProvider options={currencyOptions} initialCurrency={activeCurrency} chfToEurRate={chfToEurRate}>
              <StoreLayout settings={storeSettings} userRole={userRole}>
                <Toaster position="bottom-right" />
                {children}
                <DeferredWidgets 
                  chatEnabled={settingsMap.CHAT_ENABLED !== 'false'} 
                  chatStoreName={settingsMap.CHAT_STORE_NAME || settingsMap.STORE_NAME || 'WÄLTI SHOP'} 
                  chatStoreIcon={settingsMap.CHAT_STORE_ICON || settingsMap.HEADER_LOGO_IMAGE || settingsMap.FAVICON_IMAGE || '/logo.png'} 
                />
              </StoreLayout>
            </CurrencyProvider>
          </PostHogProvider>
        </NextIntlClientProvider>
        <GoogleAnalytics gaId={settingsMap.GOOGLE_ANALYTICS_ID} />
      </body>
    </html>
  );
}
