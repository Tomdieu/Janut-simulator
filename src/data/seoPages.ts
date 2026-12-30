// Single list of pages for SEO, prerendered HTML meta tags, JSON-LD, and the sitemap.
// To add a page: add an entry here. The sitemap generator, prerender script, and
// client-side SEO hook all read from this list.
import { FAQ_ITEMS } from './faq';

export interface SeoPage {
  path: string;
  title: string;
  description: string;
  changeFrequency?: 'daily' | 'weekly' | 'monthly';
  priority?: number;
  /** Robots directive for this page. Defaults to 'index, follow'. */
  robots?: string;
  /** Whether to include this page in sitemap.xml. Defaults to true. */
  indexable?: boolean;
  /** OpenGraph og:type. Defaults to 'website'. */
  ogType?: 'website' | 'article';
  /** Primary Schema.org entity type for this page. */
  schemaType?: 'WebApplication' | 'TechArticle' | 'AboutPage' | 'ContactPage' | 'WebPage' | 'FAQPage';
  /** Human-readable breadcrumb label for subpages. */
  breadcrumb?: string;
}

export const SITE_NAME = 'Janut Simulator';
export const SITE_URL = 'https://janut.vercel.app';
export const AUTHOR_NAME = 'Tomdieu Ivan';
export const AUTHOR_SITE_URL = 'https://ivantomdieu.vercel.app/';
export const REPO_URL = 'https://github.com/Tomdieu/Janut-simulator';
export const SITE_DEFINITION =
  'Janut Simulator is a free browser tool that models system logic as a flow diagram. Build actors, branches, loops, and ledgers, then step through each token to watch variables and invariants change. It is a diagram and simulation tool, not a video game.';
export const OG_IMAGE_PATH = '/og-image.jpg';
export const OG_IMAGE_WIDTH = 1376;
export const OG_IMAGE_HEIGHT = 768;
export const OG_IMAGE_ALT =
  'Janut Simulator visual flow diagram with connected nodes, a decision branch, and moving tokens';

export const SEO_PAGES: SeoPage[] = [
  {
    path: '/',
    title: 'Janut Simulator — Visual Flow and System Logic Modeler',
    description:
      'Janut Simulator is a free browser tool to model system logic. Build actors, branches, loops, and ledgers on a canvas, step through every token, check live invariants, and record the run as video.',
    changeFrequency: 'weekly',
    priority: 1.0,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'WebApplication',
  },
  {
    path: '/docs',
    title: 'Documentation & User Guide — Janut Simulator',
    description:
      'Learn how to build flow models, run discrete-event simulations, declare variables, write live invariants, share links, and export video.',
    changeFrequency: 'weekly',
    priority: 0.8,
    robots: 'index, follow',
    indexable: true,
    ogType: 'article',
    schemaType: 'TechArticle',
    breadcrumb: 'Documentation',
  },
  {
    path: '/mcp',
    title: 'Connect Janut Simulator to an AI Agent — MCP Setup',
    description:
      'Connect Janut Simulator as a remote MCP server in AI agents such as Claude Code, Cursor, and VS Code. Create a bearer token in the dashboard and let your agent build, validate, and run flow models.',
    changeFrequency: 'monthly',
    priority: 0.7,
    robots: 'index, follow',
    indexable: true,
    ogType: 'article',
    schemaType: 'TechArticle',
    breadcrumb: 'MCP setup',
  },
  {
    path: '/simulator',
    title: 'Simulator Workspace — Janut Simulator',
    description:
      'Open the interactive Janut Simulator workspace to edit flowcharts, inspect variables, verify live invariants, and record simulation runs.',
    changeFrequency: 'weekly',
    priority: 0.8,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'WebApplication',
    breadcrumb: 'Simulator',
  },
  {
    path: '/dashboard',
    title: 'Your Simulations Dashboard — Janut Simulator',
    description:
      'Manage, duplicate, or delete the flow simulations saved to your Janut Simulator account, or start a new model from a blank canvas.',
    changeFrequency: 'weekly',
    priority: 0.2,
    robots: 'noindex, follow',
    indexable: false,
    ogType: 'website',
    schemaType: 'WebPage',
    breadcrumb: 'Dashboard',
  },
  {
    path: '/about',
    title: 'About Janut Simulator — Visual Flow Modeling',
    description:
      'Meet the maker behind Janut Simulator and learn why we built a visual discrete-event flow modeler that makes system logic transparent.',
    changeFrequency: 'monthly',
    priority: 0.6,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'AboutPage',
    breadcrumb: 'About',
  },
  {
    path: '/faq',
    title: 'Janut Simulator FAQ — What It Is, Cost, and Use Cases',
    description:
      'Answers about Janut Simulator: what it does, that it is a free browser tool and not a game, if you need an account, what you can model, and how to share or record a run.',
    changeFrequency: 'monthly',
    priority: 0.7,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'FAQPage',
    breadcrumb: 'FAQ',
  },
  {
    path: '/contact',
    title: 'Contact Us — Janut Simulator Support & Feedback',
    description:
      'Send feedback, report a bug, or ask questions about Janut Simulator. Reach out by email or explore the source code on GitHub.',
    changeFrequency: 'monthly',
    priority: 0.5,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'ContactPage',
    breadcrumb: 'Contact',
  },
  {
    path: '/privacy',
    title: 'Privacy Policy — Janut Simulator',
    description:
      'Read how Janut Simulator collects, stores, and protects your data, including guest local storage, optional accounts, and analytics.',
    changeFrequency: 'monthly',
    priority: 0.3,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'WebPage',
    breadcrumb: 'Privacy Policy',
  },
  {
    path: '/terms',
    title: 'Terms of Service — Janut Simulator',
    description:
      'Review the terms governing your use of Janut Simulator, including user-created models, shared links, and free service availability.',
    changeFrequency: 'monthly',
    priority: 0.3,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'WebPage',
    breadcrumb: 'Terms of Service',
  },
];

export function getAbsoluteUrl(path: string, baseUrl: string = SITE_URL): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  return `${normalizedBase}${path === '/' ? '/' : path}`;
}

export function getOgImageUrl(baseUrl: string = SITE_URL): string {
  return `${baseUrl.replace(/\/+$/, '')}${OG_IMAGE_PATH}`;
}

export function buildJsonLd(page: SeoPage, baseUrl: string = SITE_URL): Record<string, unknown> {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const pageUrl = getAbsoluteUrl(page.path, normalizedBase);
  const imageUrl = getOgImageUrl(normalizedBase);

  // Named entity. The alternate names and sameAs links help search engines link
  // the brand "Janut" to this site and not to unrelated products.
  const organizationNode = {
    '@type': 'Organization',
    '@id': `${normalizedBase}/#organization`,
    name: SITE_NAME,
    alternateName: ['Janut', 'Janut flow simulator'],
    url: `${normalizedBase}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${normalizedBase}/favicon-192x192.png`,
      width: 192,
      height: 192,
    },
    description: SITE_DEFINITION,
    founder: {
      '@type': 'Person',
      name: AUTHOR_NAME,
      url: AUTHOR_SITE_URL,
    },
    sameAs: [REPO_URL, AUTHOR_SITE_URL],
  };

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${normalizedBase}/#website`,
    url: `${normalizedBase}/`,
    name: SITE_NAME,
    alternateName: 'Janut',
    description:
      'Visual discrete-event flow modeler and interactive simulation engine for tracing variables, tokens, invariants, and state transitions.',
    publisher: { '@id': `${normalizedBase}/#organization` },
    inLanguage: 'en',
  };

  const appNode = {
    '@type': 'WebApplication',
    '@id': `${normalizedBase}/#app`,
    name: SITE_NAME,
    url: `${normalizedBase}/`,
    image: imageUrl,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'All',
    browserRequirements: 'Requires a modern web browser with JavaScript enabled.',
    description:
      'Build actors, branches, loops, variables, and ledgers on a canvas, then step through every token, check live invariants, and record the run as video.',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    featureList: [
      'Discrete-event flow simulation',
      'Live invariants',
      'Variable and ledger tracking',
      'Share links with step bookmarks',
      '1080p WebM run recording',
    ],
    author: { '@type': 'Person', name: AUTHOR_NAME, url: AUTHOR_SITE_URL },
    publisher: { '@id': `${normalizedBase}/#organization` },
    isPartOf: { '@id': `${normalizedBase}/#website` },
  };

  // The app node is on every page so that "about" references always resolve.
  const graph: Record<string, unknown>[] = [organizationNode, websiteNode, appNode];

  if (page.schemaType === 'FAQPage') {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      url: pageUrl,
      name: page.title,
      description: page.description,
      inLanguage: 'en',
      isPartOf: { '@id': `${normalizedBase}/#website` },
      about: { '@id': `${normalizedBase}/#app` },
      mainEntity: FAQ_ITEMS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
  } else if (page.schemaType === 'TechArticle') {
    graph.push({
      '@type': 'TechArticle',
      '@id': `${pageUrl}#article`,
      headline: page.title,
      description: page.description,
      url: pageUrl,
      image: imageUrl,
      inLanguage: 'en',
      author: {
        '@type': 'Person',
        name: 'Tomdieu Ivan',
      },
      isPartOf: { '@id': `${normalizedBase}/#website` },
      about: { '@id': `${normalizedBase}/#app` },
    });
  } else {
    // The home page already carries #app (WebApplication), so its page node is a plain WebPage.
    graph.push({
      '@type': page.schemaType === 'WebApplication' ? 'WebPage' : page.schemaType || 'WebPage',
      '@id': `${pageUrl}#webpage`,
      name: page.title,
      description: page.description,
      url: pageUrl,
      inLanguage: 'en',
      isPartOf: { '@id': `${normalizedBase}/#website` },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: imageUrl,
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
      },
    });
  }

  if (page.path !== '/' && page.breadcrumb) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${normalizedBase}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: page.breadcrumb,
          item: pageUrl,
        },
      ],
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
