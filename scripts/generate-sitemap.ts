// Builds public/sitemap.xml and public/robots.txt from src/data/seoPages.ts.
// Run with: npm run sitemap
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEO_PAGES, SITE_URL } from '../src/data/seoPages';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = resolve(rootDir, 'public');

const envSiteUrl = process.env.SITE_URL?.trim();
const isLocalhost =
  !envSiteUrl || /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(envSiteUrl);
const baseUrl = (isLocalhost ? SITE_URL : envSiteUrl).replace(/\/+$/, '');
const today = new Date().toISOString().slice(0, 10);

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const urls = SEO_PAGES.filter((page) => page.indexable !== false).map((page) => {
  const loc = `${baseUrl}${page.path === '/' ? '/' : page.path}`;
  return [
    '  <url>',
    `    <loc>${escapeXml(loc)}</loc>`,
    `    <lastmod>${today}</lastmod>`,
    `    <changefreq>${page.changeFrequency || 'weekly'}</changefreq>`,
    `    <priority>${(page.priority ?? 0.5).toFixed(1)}</priority>`,
    '  </url>',
  ].join('\n');
}).join('\n');

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  urls,
  '</urlset>',
  '',
].join('\n');

const robots = [
  'User-agent: *',
  'Allow: /',
  '',
  `Sitemap: ${baseUrl}/sitemap.xml`,
  '',
].join('\n');

mkdirSync(publicDir, { recursive: true });
writeFileSync(resolve(publicDir, 'sitemap.xml'), sitemap, 'utf8');
writeFileSync(resolve(publicDir, 'robots.txt'), robots, 'utf8');

const indexableCount = SEO_PAGES.filter((page) => page.indexable !== false).length;
console.log(`Sitemap written with ${indexableCount} indexable pages. Base URL: ${baseUrl}`);
