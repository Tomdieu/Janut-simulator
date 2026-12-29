import { useEffect } from 'react';
import {
  OG_IMAGE_ALT,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  SEO_PAGES,
  SITE_NAME,
  SITE_URL,
  buildJsonLd,
  getAbsoluteUrl,
  getOgImageUrl,
  type SeoPage,
} from '../data/seoPages';

export type AppView =
  | 'landing'
  | 'docs'
  | 'mcp'
  | 'simulator'
  | 'about'
  | 'faq'
  | 'dashboard'
  | 'admin'
  | 'contact'
  | 'privacy'
  | 'terms';

function pageForView(view: AppView): SeoPage {
  if (view === 'admin') {
    // Admin pages are private. Keep them out of search engines.
    return {
      path: '/admin',
      title: 'Admin dashboard · Janut Simulator',
      description: 'Private admin area.',
      robots: 'noindex, nofollow',
      indexable: false,
    };
  }
  const path = view === 'landing' ? '/' : `/${view}`;
  return SEO_PAGES.find((page) => page.path === path) ?? SEO_PAGES[0];
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLd(data: Record<string, unknown>) {
  let script = document.head.querySelector<HTMLScriptElement>(
    'script[type="application/ld+json"][data-seo="jsonld"]'
  );
  if (!script) {
    script =
      document.head.querySelector<HTMLScriptElement>('script[type="application/ld+json"]') ??
      document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-seo', 'jsonld');
    if (!script.parentNode) {
      document.head.appendChild(script);
    }
  }
  script.textContent = JSON.stringify(data);
}

/** Sets title, description, robots, canonical link, OpenGraph/Twitter tags, and JSON-LD for the current view. */
export function usePageSeo(view: AppView) {
  useEffect(() => {
    const page = pageForView(view);
    const url = getAbsoluteUrl(page.path, SITE_URL);
    const imageUrl = getOgImageUrl(SITE_URL);
    const robots = page.robots || 'index, follow';
    const ogType = page.ogType || 'website';

    document.title = page.title;
    upsertMeta('name', 'description', page.description);
    upsertMeta('name', 'robots', robots);
    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:title', page.title);
    upsertMeta('property', 'og:description', page.description);
    upsertMeta('property', 'og:url', url);
    upsertMeta('property', 'og:image', imageUrl);
    upsertMeta('property', 'og:image:width', String(OG_IMAGE_WIDTH));
    upsertMeta('property', 'og:image:height', String(OG_IMAGE_HEIGHT));
    upsertMeta('property', 'og:image:alt', OG_IMAGE_ALT);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', page.title);
    upsertMeta('name', 'twitter:description', page.description);
    upsertMeta('name', 'twitter:image', imageUrl);
    upsertMeta('name', 'twitter:image:alt', OG_IMAGE_ALT);
    upsertCanonical(url);
    upsertJsonLd(buildJsonLd(page, SITE_URL));
  }, [view]);
}
