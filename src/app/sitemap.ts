import type { MetadataRoute } from 'next';
import { SEO_PAGES, SITE_URL } from '../data/seoPages';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.SITE_URL?.trim() || SITE_URL).replace(/\/+$/, '');
  return SEO_PAGES.filter((page) => page.indexable !== false).map((page) => ({
    url: `${baseUrl}${page.path === '/' ? '/' : page.path}`,
    ...(page.lastModified ? { lastModified: page.lastModified } : {}),
    changeFrequency: page.changeFrequency || 'weekly',
    priority: page.priority ?? 0.5,
  }));
}
