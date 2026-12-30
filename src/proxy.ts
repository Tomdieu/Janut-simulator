import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getCanonicalRedirect } from './screens/routes';

const LEGACY_SIMULATOR_PARAMS = ['flow', 'flowz', 'scene', 'share', 'sim'];

/** Sends old links and unknown paths to their canonical route. */
export function proxy(request: NextRequest) {
  const { pathname, search, hash } = request.nextUrl;

  if (pathname === '/') {
    const params = request.nextUrl.searchParams;
    if (
      LEGACY_SIMULATOR_PARAMS.some((key) => params.get(key)) ||
      hash.includes('flow=') ||
      hash.includes('sim=')
    ) {
      const url = request.nextUrl.clone();
      url.pathname = '/simulator';
      return NextResponse.redirect(url);
    }
    if (params.get('docs') === 'true' || hash.includes('docs')) {
      const url = request.nextUrl.clone();
      url.pathname = '/docs';
      url.search = '';
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  const redirect = getCanonicalRedirect(pathname, search, hash, false);
  if (redirect && redirect !== pathname + search) {
    return NextResponse.redirect(new URL(redirect, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon|og-image|robots.txt|sitemap.xml|googleaba4622ffbc89fd1.html|llms.txt|.*\\..*).*)',
  ],
};
