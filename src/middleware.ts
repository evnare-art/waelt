import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/utils/supabase/middleware'
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import {
  extractLocaleFromPathname,
  isExcludedFromLocaleRouting,
  detectPreferredLocale,
  LOCALE_COOKIE_NAME,
} from '@/lib/i18nRouting'

// Initialize Redis and Ratelimit if env vars are present
const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

let ratelimit: Ratelimit | null = null;
if (redisUrl && redisToken) {
  ratelimit = new Ratelimit({
    redis: new Redis({ url: redisUrl, token: redisToken }),
    limiter: Ratelimit.slidingWindow(30, '10 s'), // 30 max requests per 10 seconds per IP
    analytics: true,
  });
}

function copyCookies(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie);
  });
}

export async function middleware(request: NextRequest) {
  const isPrefetch = request.headers.get('purpose') === 'prefetch' || request.headers.get('x-middleware-prefetch') === '1';
  const { locale: urlLocale, pathnameWithoutLocale } = extractLocaleFromPathname(request.nextUrl.pathname);
  const isAdminRoute = pathnameWithoutLocale === '/admin' || pathnameWithoutLocale.startsWith('/admin/');

  // 1. Rate Limiting Check (Protection anti-DDoS / Brute force sur routes publiques)
  if (ratelimit && !isAdminRoute && !isPrefetch) {
    // Get IP address from headers (Vercel sets x-forwarded-for)
    const forwardedFor = request.headers.get('x-forwarded-for');
    const ip = forwardedFor ? forwardedFor.split(',')[0].trim() : (request as any).ip ?? '127.0.0.1';
    
    // Check limit for this IP
    const { success, limit, reset, remaining } = await ratelimit.limit(`ratelimit_${ip}`);
    
    if (!success) {
      const isRSC = request.headers.get('rsc') === '1' || request.nextUrl.searchParams.has('_rsc');
      if (isRSC || request.headers.get('accept')?.includes('application/json')) {
        return NextResponse.json(
          { error: 'Too Many Requests', retryAfter: Math.ceil((reset - Date.now()) / 1000) },
          {
            status: 429,
            headers: {
              'X-RateLimit-Limit': limit.toString(),
              'X-RateLimit-Remaining': remaining.toString(),
              'X-RateLimit-Reset': reset.toString(),
              'Retry-After': Math.ceil((reset - Date.now()) / 1000).toString(),
            }
          }
        );
      }

      return new NextResponse(
        `<!DOCTYPE html><html><head><title>429 Too Many Requests</title><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="font-family: system-ui; text-align: center; padding: 2rem; background: #f9fafb;"><h1 style="color: #ef4444;">Access temporarily blocked</h1><p>You have sent too many requests in a short time.</p><p>For security reasons, please wait a few seconds before trying again.</p></body></html>`,
        { 
          status: 429, 
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'X-RateLimit-Limit': limit.toString(),
            'X-RateLimit-Remaining': remaining.toString(),
            'X-RateLimit-Reset': reset.toString(),
            'Retry-After': Math.ceil((reset - Date.now()) / 1000).toString(),
          } 
        }
      );
    }
  }

  // 2. Update Supabase session
  const supabaseResponse = await updateSession(request);

  const hasSession = request.cookies
    .getAll()
    .some(
      (c) =>
        c.name.startsWith('sb-') &&
        (c.name.endsWith('-auth-token') || c.name.includes('-auth-token.'))
    );

  // Case A: URL has a managed locale prefix (/fr or /de)
  if (urlLocale !== null) {
    if (isExcludedFromLocaleRouting(pathnameWithoutLocale)) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = pathnameWithoutLocale;
      const redirectResponse = NextResponse.redirect(redirectUrl);
      copyCookies(supabaseResponse, redirectResponse);
      return redirectResponse;
    }

    if (
      (pathnameWithoutLocale === '/account' ||
        pathnameWithoutLocale.startsWith('/account/')) &&
      !hasSession
    ) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = `/${urlLocale}/login`;
      const redirectResponse = NextResponse.redirect(loginUrl);
      copyCookies(supabaseResponse, redirectResponse);
      return redirectResponse;
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-locale', urlLocale);
    requestHeaders.set('x-pathname', pathnameWithoutLocale);
    requestHeaders.set('x-full-pathname', request.nextUrl.pathname);

    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = pathnameWithoutLocale;

    const rewriteResponse = NextResponse.rewrite(rewriteUrl, {
      request: { headers: requestHeaders },
    });
    copyCookies(supabaseResponse, rewriteResponse);

    if (request.cookies.get(LOCALE_COOKIE_NAME)?.value !== urlLocale) {
      rewriteResponse.cookies.set(LOCALE_COOKIE_NAME, urlLocale, {
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
        sameSite: 'lax',
        httpOnly: false,
      });
    }

    rewriteResponse.headers.set('x-pathname', pathnameWithoutLocale);
    rewriteResponse.headers.set('x-locale', urlLocale);
    return rewriteResponse;
  }

  // Case B: No locale prefix in URL
  const rawPathname = request.nextUrl.pathname;

  if (isExcludedFromLocaleRouting(rawPathname)) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-pathname', rawPathname);
    const nextResponse = NextResponse.next({
      request: { headers: requestHeaders },
    });
    copyCookies(supabaseResponse, nextResponse);
    nextResponse.headers.set('x-pathname', rawPathname);
    return nextResponse;
  }

  if (request.method === 'GET' || request.method === 'HEAD') {
    const preferred = detectPreferredLocale(
      request.cookies.get(LOCALE_COOKIE_NAME)?.value,
      request.headers.get('accept-language')
    );

    const redirectUrl = request.nextUrl.clone();
    const isUnauthenticatedAccount =
      (rawPathname === '/account' || rawPathname.startsWith('/account/')) &&
      !hasSession;

    if (isUnauthenticatedAccount) {
      redirectUrl.pathname = `/${preferred}/login`;
    } else {
      redirectUrl.pathname =
        rawPathname === '/' ? `/${preferred}` : `/${preferred}${rawPathname}`;
    }

    const usePermanentRedirect =
      rawPathname !== '/' && !isUnauthenticatedAccount && preferred === 'fr';

    const redirectResponse = NextResponse.redirect(
      redirectUrl,
      usePermanentRedirect ? 301 : 307
    );
    copyCookies(supabaseResponse, redirectResponse);
    return redirectResponse;
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-pathname', rawPathname);
  const nextResponse = NextResponse.next({
    request: { headers: requestHeaders },
  });
  copyCookies(supabaseResponse, nextResponse);
  nextResponse.headers.set('x-pathname', rawPathname);
  return nextResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
