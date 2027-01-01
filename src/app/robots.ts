import type { MetadataRoute } from 'next';
import { SITE_URL } from '../data/seoPages';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.SITE_URL?.trim() || SITE_URL).replace(/\/+$/, '');
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/dashboard', '/profile', '/admin', '/oauth/'],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
