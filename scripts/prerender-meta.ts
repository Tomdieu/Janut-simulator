// Generates per-route static HTML files in dist/ with each page's exact SEO meta tags
// and Schema.org JSON-LD baked in, so non-JS social crawlers (X, Slack, Discord, LinkedIn,
// WhatsApp, Facebook) receive accurate previews for every route.
// Run after `vite build` via: npm run build
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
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
} from '../src/data/seoPages';
import { buildStaticHtml } from '../src/data/seoStaticContent';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = resolve(rootDir, 'dist');
const envSiteUrl = process.env.SITE_URL?.trim();
const isLocalhost =
  !envSiteUrl || /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(envSiteUrl);
const baseUrl = (isLocalhost ? SITE_URL : envSiteUrl).replace(/\/+$/, '');

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function replaceMetaTag(
  html: string,
  attr: 'name' | 'property',
  key: string,
  content: string
): string {
  const safe = escapeHtml(content);
  const pattern = new RegExp(
    `<meta\\s+[^>]*${attr}="${key}"[^>]*>`,
    'i'
  );
  const replacement = `<meta ${attr}="${key}" content="${safe}" />`;
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

function replaceCanonical(html: string, href: string): string {
  const safe = escapeHtml(href);
  const pattern = /<link\s+[^>]*rel="canonical"[^>]*>/i;
  const replacement = `<link rel="canonical" href="${safe}" />`;
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

function replaceJsonLd(html: string, jsonLd: Record<string, unknown>): string {
  const serialized = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
  const pattern = /<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/i;
  const replacement = `<script type="application/ld+json" data-seo="jsonld">${serialized}</script>`;
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

function renderHtmlForPage(template: string, page: SeoPage): string {
  const url = getAbsoluteUrl(page.path, baseUrl);
  const imageUrl = getOgImageUrl(baseUrl);
  const robots = page.robots || 'index, follow';
  const ogType = page.ogType || 'website';

  let out = template.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(page.title)}</title>`
  );
  out = replaceMetaTag(out, 'name', 'description', page.description);
  out = replaceMetaTag(out, 'name', 'robots', robots);
  out = replaceCanonical(out, url);
  out = replaceMetaTag(out, 'property', 'og:site_name', SITE_NAME);
  out = replaceMetaTag(out, 'property', 'og:type', ogType);
  out = replaceMetaTag(out, 'property', 'og:title', page.title);
  out = replaceMetaTag(out, 'property', 'og:description', page.description);
  out = replaceMetaTag(out, 'property', 'og:url', url);
  out = replaceMetaTag(out, 'property', 'og:image', imageUrl);
  out = replaceMetaTag(out, 'property', 'og:image:width', String(OG_IMAGE_WIDTH));
  out = replaceMetaTag(out, 'property', 'og:image:height', String(OG_IMAGE_HEIGHT));
  out = replaceMetaTag(out, 'property', 'og:image:alt', OG_IMAGE_ALT);
  out = replaceMetaTag(out, 'name', 'twitter:card', 'summary_large_image');
  out = replaceMetaTag(out, 'name', 'twitter:title', page.title);
  out = replaceMetaTag(out, 'name', 'twitter:description', page.description);
  out = replaceMetaTag(out, 'name', 'twitter:image', imageUrl);
  out = replaceMetaTag(out, 'name', 'twitter:image:alt', OG_IMAGE_ALT);
  out = replaceJsonLd(out, buildJsonLd(page, baseUrl));
  out = injectStaticContent(out, page.path);
  return out;
}

/**
 * Puts readable text inside #root. Crawlers that do not run JavaScript get the page
 * summary; React replaces this block when the app mounts.
 */
function injectStaticContent(html: string, path: string): string {
  const block = buildStaticHtml(path);
  if (!block) return html;
  return html.replace(
    '<div id="root"></div>',
    `<div id="root"><div data-prerender="true">${block}</div></div>`
  );
}

const template = readFileSync(resolve(distDir, 'index.html'), 'utf8');

for (const page of SEO_PAGES) {
  const html = renderHtmlForPage(template, page);
  if (page.path === '/') {
    writeFileSync(resolve(distDir, 'index.html'), html, 'utf8');
  } else {
    const cleanPath = page.path.replace(/^\/+|\/+$/g, '');
    const targetDir = resolve(distDir, cleanPath);
    mkdirSync(targetDir, { recursive: true });
    writeFileSync(resolve(targetDir, 'index.html'), html, 'utf8');
  }
}

console.log(`Prerendered SEO metadata for ${SEO_PAGES.length} routes.`);
