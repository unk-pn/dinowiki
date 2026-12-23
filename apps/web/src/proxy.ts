import { PaleoHttpError, paleoApi } from '@/lib/paleo-api';
import { hasLocale } from 'next-intl';
import createMiddleware from 'next-intl/middleware';
import { type NextRequest, NextResponse } from 'next/server';
import { routing } from './i18n/routing';

const localize = createMiddleware(routing);

export default async function proxy(request: NextRequest) {
  const localized = localize(request);
  if (localized.headers.has('location') || request.headers.has('rsc')) {
    return localized;
  }

  const [, locale, section, key, ...rest] = request.nextUrl.pathname.split('/');
  if (
    (request.method !== 'GET' && request.method !== 'HEAD') ||
    section !== 'catalog' ||
    !key ||
    rest.length ||
    !hasLocale(routing.locales, locale)
  ) {
    return localized;
  }

  try {
    // A direct document can start streaming before its page calls notFound().
    await paleoApi.getGenus(decodeURIComponent(key), locale, request.signal);
  } catch (error) {
    if (
      error instanceof PaleoHttpError &&
      error.status === 404 &&
      error.code === 'not_found'
    ) {
      const missing = request.nextUrl.clone();
      // This descendant has no route and renders the application's 404 page.
      missing.pathname += '/not-found';
      missing.search = '';
      return NextResponse.rewrite(missing, { status: 404 });
    }
  }

  return localized;
}

export const config = {
  matcher: ['/((?!api|trpc|_next|_vercel|.*\\..*).*)'],
};
