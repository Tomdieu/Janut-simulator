// One place that turns a URL into a page.
// Add a route here, add the page in this folder, then add the matching src/app page.

import { SEO_PAGES } from '../data/seoPages';

export type AppView =
  | 'landing'
  | 'docs'
  | 'mcp'
  | 'simulator'
  | 'about'
  | 'faq'
  | 'dashboard'
  | 'profile'
  | 'admin'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'content';

export interface RouteMatch {
  /** The page to show. */
  view: AppView;
  /** Simulation id from /simulator/:sceneId, or null. */
  sceneId: string | null;
  /** True when the path name is a real route, not an old or unknown link. */
  isKnownPath: boolean;
  /** True for /simulator and /simulator/:sceneId. */
  isSimulator: boolean;
}

const SIMULATOR_PREFIX = '/simulator';
const ADMIN_PATHS = new Set([
  '/admin',
  '/admin/simulations',
  '/admin/users',
  '/admin/access',
]);

function isPath(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}

/** Read the simulation id from /simulator/:sceneId. */
function readSceneId(pathname: string): string | null {
  if (!pathname.startsWith(`${SIMULATOR_PREFIX}/`)) return null;
  const id = pathname.slice(SIMULATOR_PREFIX.length + 1);
  if (!id) return null;
  try {
    return decodeURIComponent(id);
  } catch {
    return null;
  }
}

/**
 * Resolve the page for a URL. Old links on "/" still open the page they mean,
 * for example ?sim=123, ?flow=..., ?docs=true or #docs.
 */
export function matchRoute(pathname: string, search: string, hash: string): RouteMatch {
  if (pathname === '/mcp') {
    return { view: 'mcp', sceneId: null, isKnownPath: true, isSimulator: false };
  }
  if (isPath(pathname, '/docs')) {
    return { view: 'docs', sceneId: null, isKnownPath: true, isSimulator: false };
  }
  if (isPath(pathname, SIMULATOR_PREFIX)) {
    return { view: 'simulator', sceneId: readSceneId(pathname), isKnownPath: true, isSimulator: true };
  }
  if (pathname === '/about') {
    return { view: 'about', sceneId: null, isKnownPath: true, isSimulator: false };
  }
  if (pathname === '/faq') {
    return { view: 'faq', sceneId: null, isKnownPath: true, isSimulator: false };
  }
  if (pathname === '/dashboard') {
    return { view: 'dashboard', sceneId: null, isKnownPath: true, isSimulator: false };
  }
  if (pathname === '/profile') {
    return { view: 'profile', sceneId: null, isKnownPath: true, isSimulator: false };
  }
  if (ADMIN_PATHS.has(pathname)) {
    return { view: 'admin', sceneId: null, isKnownPath: true, isSimulator: false };
  }
  if (pathname === '/contact') {
    return { view: 'contact', sceneId: null, isKnownPath: true, isSimulator: false };
  }
  if (pathname === '/privacy') {
    return { view: 'privacy', sceneId: null, isKnownPath: true, isSimulator: false };
  }
  if (pathname === '/terms') {
    return { view: 'terms', sceneId: null, isKnownPath: true, isSimulator: false };
  }

  // SEO landing pages and guides live in real Next.js routes. Keep them out of
  // the legacy redirect path so the proxy does not send them to the home page.
  if (pathname !== '/' && SEO_PAGES.some((page) => page.path === pathname)) {
    return { view: 'content', sceneId: null, isKnownPath: true, isSimulator: false };
  }

  if (pathname === '/') {
    const params = new URLSearchParams(search);
    const legacySimulatorLink =
      params.get('flow') ||
      params.get('flowz') ||
      params.get('scene') ||
      params.get('sim') ||
      params.get('share') ||
      hash.includes('flow=') ||
      hash.includes('sim=');
    if (legacySimulatorLink) {
      return { view: 'simulator', sceneId: null, isKnownPath: true, isSimulator: true };
    }
    if (params.get('docs') === 'true' || hash.includes('docs')) {
      return { view: 'docs', sceneId: null, isKnownPath: true, isSimulator: false };
    }
    return { view: 'landing', sceneId: null, isKnownPath: true, isSimulator: false };
  }

  return { view: 'landing', sceneId: null, isKnownPath: false, isSimulator: false };
}

/**
 * Where an old or unknown link should go. Returns null when no redirect is needed.
 */
export function getCanonicalRedirect(
  pathname: string,
  search: string,
  hash: string,
  hasSharedScene: boolean
): string | null {
  if (
    pathname === '/mcp' ||
    isPath(pathname, '/docs') ||
    isPath(pathname, SIMULATOR_PREFIX) ||
    isPath(pathname, '/oauth') ||
    isPath(pathname, '/s')
  ) return null;
  if (matchRoute(pathname, search, hash).isKnownPath) return null;

  if (pathname !== '/') return '/';

  const params = new URLSearchParams(search);
  if (
    hasSharedScene ||
    params.get('flow') ||
    params.get('flowz') ||
    params.get('scene') ||
    params.get('share')
  ) {
    return `${SIMULATOR_PREFIX}${search}${hash}`;
  }
  if (params.get('docs') === 'true' || hash.includes('docs')) return '/docs';

  const simId =
    params.get('sim') || (hash.startsWith('#sim=') ? hash.slice(1).split('&')[0].slice(4) : null);
  if (simId) return `${SIMULATOR_PREFIX}/${encodeURIComponent(simId)}`;

  return null;
}
