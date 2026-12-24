import { useEffect } from 'react';
import { SEO_PAGES, SITE_URL, type SeoPage } from '../data/seoPages';

export type AppView = 'landing' | 'docs' | 'simulator' | 'about' | 'dashboard' | 'contact' | 'privacy' | 'terms';

function pageForView(view: AppView): SeoPage {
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

/** Sets the title, description, canonical link, and social tags for the current page. */
export function usePageSeo(view: AppView) {
  useEffect(() => {
    const page = pageForView(view);
    const url = `${SITE_URL}${page.path === '/' ? '/' : page.path}`;

    document.title = page.title;
    upsertMeta('name', 'description', page.description);
    upsertMeta('name', 'robots', 'index, follow');
    upsertMeta('property', 'og:title', page.title);
    upsertMeta('property', 'og:description', page.description);
    upsertMeta('property', 'og:url', url);
    upsertMeta('name', 'twitter:title', page.title);
    upsertMeta('name', 'twitter:description', page.description);
    upsertCanonical(url);
  }, [view]);
}
