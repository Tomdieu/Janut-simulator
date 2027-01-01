import type { Metadata } from 'next';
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
  type JsonLdFaqItem,
  type SeoPage,
} from '../data/seoPages';

export function findSeoPage(path: string): SeoPage {
  return SEO_PAGES.find((page) => page.path === path) ?? SEO_PAGES[0];
}

export function pageMetadata(path: string): Metadata {
  const page = findSeoPage(path);
  const url = getAbsoluteUrl(page.path);
  const imageUrl = getOgImageUrl();
  return {
    metadataBase: new URL(SITE_URL),
    title: page.title,
    description: page.description,
    alternates: { canonical: url },
    robots: page.robots || 'index, follow',
    openGraph: {
      siteName: SITE_NAME,
      type: page.ogType || 'website',
      title: page.title,
      description: page.description,
      url,
      images: [
        {
          url: imageUrl,
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          alt: OG_IMAGE_ALT,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: page.title,
      description: page.description,
      images: [imageUrl],
    },
  };
}

export function pageJsonLd(
  path: string,
  faqs?: ReadonlyArray<JsonLdFaqItem>
): Record<string, unknown> {
  return buildJsonLd(findSeoPage(path), SITE_URL, { faqs });
}
