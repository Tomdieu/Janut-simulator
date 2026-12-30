import type { MetadataRoute } from 'next';
import { SEO_PAGES, SITE_URL } from '../data/seoPages';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.SITE_URL?.trim() || SITE_URL).replace(/\/+$/, '');
  const today = new Date();
  return SEO_PAGES.filter((page) => page.indexable !== false).map((page) => ({
    url: `${baseUrl}${page.path === '/' ? '/' : page.path}`,
    lastModified: today,
    changeFrequency: page.changeFrequency || 'weekly',
    priority: page.priority ?? 0.5,
  }));
}
