const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_BASE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  'https://waeltishop.com';

export const SITE_URL = rawSiteUrl.replace(/\/+$/, '');
