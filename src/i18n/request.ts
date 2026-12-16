import { getRequestConfig } from 'next-intl/server';
import { headers, cookies } from 'next/headers';
import { getCachedSettings } from '@/lib/cache';

export default getRequestConfig(async () => {
  let pathname = '/';
  let headerLocale: string | null = null;
  try {
    const headersList = await headers();
    pathname = headersList.get('x-pathname') || '/';
    headerLocale = headersList.get('x-locale');
  } catch {
    pathname = '/';
    headerLocale = null;
  }

  const isAdminRoute = pathname.startsWith('/admin');

  let cookieLocale: string | undefined;
  try {
    const cookieStore = await cookies();
    cookieLocale = cookieStore.get('NEXT_LOCALE')?.value;
  } catch {
    cookieLocale = undefined;
  }

  // Prioritize URL prefix header (x-locale) then cookie on storefront routes
  let locale: string | null = null;
  if (!isAdminRoute && (headerLocale === 'fr' || headerLocale === 'de')) {
    locale = headerLocale;
  } else if (!isAdminRoute && (cookieLocale === 'fr' || cookieLocale === 'de')) {
    locale = cookieLocale;
  }

  if (!locale) {
    // Fetch settings from DB
    let activeLanguage = 'fr';
    let translationScope = 'all'; // 'frontend_only', 'admin_only', 'all'

    try {
      const settings = await getCachedSettings();

      if (settings.active_language) activeLanguage = settings.active_language;
      if (settings.translation_scope) translationScope = settings.translation_scope;
    } catch (error) {
      console.error('Failed to fetch i18n settings', error);
    }

    const defaultFallback = isAdminRoute ? 'pt' : 'fr';

    if (translationScope === 'all') {
      locale = activeLanguage || defaultFallback;
    } else if (translationScope === 'frontend_only') {
      locale = isAdminRoute ? 'pt' : (activeLanguage || 'fr');
    } else if (translationScope === 'admin_only') {
      locale = isAdminRoute ? (activeLanguage || 'pt') : 'fr';
    } else {
      locale = defaultFallback;
    }
  }

  let messages;
  if (locale === 'pt') {
    messages = (await import('../../messages/pt.json')).default;
  } else if (locale === 'fr') {
    messages = (await import('../../messages/fr.json')).default;
  } else if (locale === 'es') {
    messages = (await import('../../messages/es.json')).default;
  } else if (locale === 'de') {
    messages = (await import('../../messages/de.json')).default;
  } else if (locale === 'en') {
    messages = (await import('../../messages/en.json')).default;
  } else {
    locale = 'fr';
    messages = (await import('../../messages/fr.json')).default;
  }

  return {
    locale,
    messages,
  };
});
