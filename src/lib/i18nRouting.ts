export const SUPPORTED_LOCALES = ['fr', 'de'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: AppLocale = 'fr';
export const LOCALE_COOKIE_NAME = 'NEXT_LOCALE';

const EXCLUDED_PREFIXES = ['/admin', '/api', '/preview', '/_next'];
const EXCLUDED_EXACT_PATHS = new Set([
  '/robots.txt',
  '/sitemap.xml',
  '/rss.xml',
  '/favicon.ico',
  '/manifest.json',
  '/manifest.webmanifest',
]);

const STATIC_FILE_EXT_REGEX =
  /\.(?:ico|png|jpe?g|gif|webp|avif|svg|css|js|mjs|cjs|map|woff2?|ttf|eot|otf|pdf|xml|txt|html?|json|webmanifest|mp4|webm|mp3|wav|zip)$/i;

export function isSupportedLocale(value?: string | null): value is AppLocale {
  return value === 'fr' || value === 'de';
}

export function normalizeLocale(value?: string | null): AppLocale {
  return value === 'de' ? 'de' : 'fr';
}

export function isExcludedFromLocaleRouting(pathname: string): boolean {
  if (!pathname) return false;
  const clean = pathname.split(/[?#]/)[0] || '/';
  if (EXCLUDED_EXACT_PATHS.has(clean)) return true;
  if (
    EXCLUDED_PREFIXES.some(
      (prefix) => clean === prefix || clean.startsWith(`${prefix}/`)
    )
  ) {
    return true;
  }
  return STATIC_FILE_EXT_REGEX.test(clean);
}

export function extractLocaleFromPathname(pathname: string): {
  locale: AppLocale | null;
  pathnameWithoutLocale: string;
} {
  if (!pathname) {
    return { locale: null, pathnameWithoutLocale: '/' };
  }
  const match = pathname.match(/^\/(fr|de)(?=\/|$)(.*)$/);
  if (!match) {
    return { locale: null, pathnameWithoutLocale: pathname };
  }
  const locale = match[1] as AppLocale;
  const rest = match[2];
  return {
    locale,
    pathnameWithoutLocale: rest && rest.length > 0 ? rest : '/',
  };
}

export function stripLocalePrefix(pathname: string): string {
  return extractLocaleFromPathname(pathname).pathnameWithoutLocale;
}

export function localizePath(href: string, locale: string): string {
  if (!href) return `/${normalizeLocale(locale)}`;
  const targetLocale = normalizeLocale(locale);

  if (
    href.startsWith('#') ||
    href.startsWith('//') ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(href)
  ) {
    return href;
  }

  const hashIdx = href.indexOf('#');
  const withoutHash = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
  const hashPart = hashIdx >= 0 ? href.slice(hashIdx) : '';

  const queryIdx = withoutHash.indexOf('?');
  const rawPath = queryIdx >= 0 ? withoutHash.slice(0, queryIdx) : withoutHash;
  const queryPart = queryIdx >= 0 ? withoutHash.slice(queryIdx) : '';

  if (!rawPath) {
    return href;
  }

  const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const { pathnameWithoutLocale } = extractLocaleFromPathname(normalizedPath);

  if (isExcludedFromLocaleRouting(pathnameWithoutLocale)) {
    return `${pathnameWithoutLocale}${queryPart}${hashPart}`;
  }

  const localizedBase =
    pathnameWithoutLocale === '/'
      ? `/${targetLocale}`
      : `/${targetLocale}${pathnameWithoutLocale}`;

  return `${localizedBase}${queryPart}${hashPart}`;
}

export function detectPreferredLocale(
  cookieValue?: string | null,
  acceptLanguage?: string | null
): AppLocale {
  if (isSupportedLocale(cookieValue)) {
    return cookieValue;
  }

  if (acceptLanguage) {
    const lower = acceptLanguage.toLowerCase();
    const deMatch = /\bde(?:\b|-)/.exec(lower);
    const frMatch = /\bfr(?:\b|-)/.exec(lower);
    if (deMatch && (!frMatch || deMatch.index < frMatch.index)) {
      return 'de';
    }
    if (frMatch) {
      return 'fr';
    }
  }

  return DEFAULT_LOCALE;
}

export function buildHreflangLanguages(rawPath: string, baseUrl = '') {
  const frUrl = `${baseUrl}${localizePath(rawPath, 'fr')}`;
  const deUrl = `${baseUrl}${localizePath(rawPath, 'de')}`;
  return {
    'fr-CH': frUrl,
    fr: frUrl,
    'de-CH': deUrl,
    'de-DE': deUrl,
    de: deUrl,
    'x-default': frUrl,
  };
}
