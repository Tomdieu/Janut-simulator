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
  schemaType?:
    | 'SoftwareApplication'
    | 'WebApplication'
    | 'TechArticle'
    | 'Article'
    | 'CollectionPage'
    | 'AboutPage'
    | 'ContactPage'
    | 'WebPage'
    | 'FAQPage';
  /** Human-readable breadcrumb label for subpages. */
  breadcrumb?: string;
  /** Optional parent breadcrumb, used for three-level trails such as Home > Learn > Article. */
  breadcrumbParent?: { name: string; path: string };
  /** Short headline used in Article structured data when the meta title carries a brand suffix. */
  headline?: string;
  /** ISO date used for sitemap lastModified. */
  lastModified?: string;
  /** ISO date used for Article datePublished. */
  publishedAt?: string;
  /** ISO date used for Article dateModified. */
  updatedAt?: string;
}

export const SITE_NAME = 'Janut Simulator';
export const SITE_URL = 'https://janut.vercel.app';
export const AUTHOR_NAME = 'Tomdieu Ivan';
export const AUTHOR_SITE_URL = 'https://ivantomdieu.vercel.app/';
export const REPO_URL = 'https://github.com/Tomdieu/Janut-simulator';
export const SITE_DEFINITION =
  'Janut Simulator is a free, browser-based workflow simulation tool for modeling system logic as a flow diagram. Build actors, decision branches, loops, parallel paths, and data stores on a canvas, then run the process step by step to watch variables and invariants change. It is a diagram and simulation tool, not a video game.';
export const OG_IMAGE_PATH = '/og-image.png';
export const OG_IMAGE_WIDTH = 1376;
export const OG_IMAGE_HEIGHT = 768;
export const OG_IMAGE_ALT =
  'Janut Simulator visual flow diagram with connected nodes, a decision branch, and moving tokens';

const CONTENT_DATE = '2027-01-01';

export const SEO_PAGES: SeoPage[] = [
  {
    path: '/',
    title: 'Janut Simulator — Workflow Simulation Tool & Process Flow Simulator',
    description:
      'Janut Simulator is a visual workflow and process simulation tool. Model branches, loops, and state on a canvas, run step by step, and test live invariants.',
    changeFrequency: 'weekly',
    priority: 1.0,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'SoftwareApplication',
    lastModified: CONTENT_DATE,
  },
  {
    path: '/workflow-simulation',
    title: 'Workflow Simulation Tool — Model and Run Workflows | Janut',
    description:
      'Use Janut Simulator as a visual workflow simulation tool. Model processes, run step by step, test branching and loops, and verify invariants live.',
    changeFrequency: 'weekly',
    priority: 0.9,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'WebPage',
    breadcrumb: 'Workflow simulation',
    lastModified: CONTENT_DATE,
  },
  {
    path: '/process-simulation',
    title: 'Process Simulation Software & Process Flow Simulator | Janut',
    description:
      'Visual process simulation software for business process modeling, process flow simulation, and step-by-step execution with live checks. Free in the browser.',
    changeFrequency: 'weekly',
    priority: 0.9,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'WebPage',
    breadcrumb: 'Process simulation',
    lastModified: CONTENT_DATE,
  },
  {
    path: '/system-logic-modeling',
    title: 'System Logic Modeling & Simulation Tool for Developers | Janut',
    description:
      'Model and test system logic as an executable flow. Simulate branching, loops, state, and HTTP requests, then verify behavior with live invariants.',
    changeFrequency: 'weekly',
    priority: 0.9,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'WebPage',
    breadcrumb: 'System logic modeling',
    lastModified: CONTENT_DATE,
  },
  {
    path: '/use-cases/bank-transfer-simulation',
    title: 'Bank Transfer Simulation — Payment Workflow Modeling | Janut',
    description:
      'Simulate a bank transfer step by step: funds check, parallel debit and credit, ledger posting, failure branches, and invariants that catch accounting errors.',
    changeFrequency: 'monthly',
    priority: 0.8,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'WebPage',
    breadcrumb: 'Bank transfer simulation',
    lastModified: CONTENT_DATE,
  },
  {
    path: '/use-cases/inventory-management-simulation',
    title: 'Inventory Management Simulation — Stock & Reorder Logic | Janut',
    description:
      'Model inventory management simulation with stock levels, reorder points, purchase orders, and live checks. Build and test the flow in your browser.',
    changeFrequency: 'monthly',
    priority: 0.8,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'WebPage',
    breadcrumb: 'Inventory management simulation',
    lastModified: CONTENT_DATE,
  },
  {
    path: '/use-cases/order-fulfillment-simulation',
    title: 'E-commerce Order Fulfillment Simulation | Janut Simulator',
    description:
      'Simulate e-commerce order fulfillment: order totals, parallel payment tracks, join logic, ledgers, and invariants. Try the ready-to-run Janut model.',
    changeFrequency: 'monthly',
    priority: 0.8,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'WebPage',
    breadcrumb: 'Order fulfillment simulation',
    lastModified: CONTENT_DATE,
  },
  {
    path: '/learn',
    title: 'Workflow & Process Simulation Guides — Janut Learn',
    description:
      'Practical guides on workflow simulation, process modeling, system logic testing, and step-by-step examples you can build in Janut Simulator.',
    changeFrequency: 'weekly',
    priority: 0.8,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'CollectionPage',
    breadcrumb: 'Learn',
    lastModified: CONTENT_DATE,
  },
  {
    path: '/learn/what-is-workflow-simulation',
    title: 'What Is Workflow Simulation? Definition and Examples | Janut',
    description:
      'Learn what workflow simulation is, how it differs from a static flowchart, and how to model branches, state, and invariants in Janut Simulator.',
    changeFrequency: 'monthly',
    priority: 0.7,
    robots: 'index, follow',
    indexable: true,
    ogType: 'article',
    schemaType: 'Article',
    breadcrumb: 'What is workflow simulation?',
    breadcrumbParent: { name: 'Learn', path: '/learn' },
    headline: 'What Is Workflow Simulation? Definition and Examples',
    lastModified: CONTENT_DATE,
    publishedAt: CONTENT_DATE,
    updatedAt: CONTENT_DATE,
  },
  {
    path: '/learn/workflow-modeling-vs-flowcharts',
    title: 'Workflow Modeling vs. Static Flowcharts — Key Differences | Janut',
    description:
      'Compare workflow modeling with static flowcharts: executable rules, state, branching, and live validation, with a bank transfer example.',
    changeFrequency: 'monthly',
    priority: 0.7,
    robots: 'index, follow',
    indexable: true,
    ogType: 'article',
    schemaType: 'Article',
    breadcrumb: 'Workflow modeling vs. flowcharts',
    breadcrumbParent: { name: 'Learn', path: '/learn' },
    headline: 'Workflow Modeling vs. Static Flowcharts',
    lastModified: CONTENT_DATE,
    publishedAt: CONTENT_DATE,
    updatedAt: CONTENT_DATE,
  },
  {
    path: '/learn/simulate-business-process-step-by-step',
    title: 'How to Simulate a Business Process Step by Step | Janut',
    description:
      'A practical seven-step method for business process simulation: map steps, define state, add decisions, write invariants, and inspect the execution trace.',
    changeFrequency: 'monthly',
    priority: 0.7,
    robots: 'index, follow',
    indexable: true,
    ogType: 'article',
    schemaType: 'Article',
    breadcrumb: 'Simulate a business process',
    breadcrumbParent: { name: 'Learn', path: '/learn' },
    headline: 'How to Simulate a Business Process Step by Step',
    lastModified: CONTENT_DATE,
    publishedAt: CONTENT_DATE,
    updatedAt: CONTENT_DATE,
  },
  {
    path: '/learn/simulate-bank-transfer-process',
    title: 'How to Simulate a Bank Transfer Process | Janut',
    description:
      'Model a bank transfer with a funds check, parallel debit and credit, ledger posting, and invariants that prove the money stays conserved.',
    changeFrequency: 'monthly',
    priority: 0.7,
    robots: 'index, follow',
    indexable: true,
    ogType: 'article',
    schemaType: 'Article',
    breadcrumb: 'Simulate a bank transfer',
    breadcrumbParent: { name: 'Learn', path: '/learn' },
    headline: 'How to Model and Simulate a Bank Transfer Process',
    lastModified: CONTENT_DATE,
    publishedAt: CONTENT_DATE,
    updatedAt: CONTENT_DATE,
  },
  {
    path: '/learn/simulate-order-fulfillment-process',
    title: 'How to Simulate E-commerce Order Fulfillment | Janut',
    description:
      'Step-by-step guide to modeling order fulfillment: split payment, join parallel branches, update inventory, and test checks before implementation.',
    changeFrequency: 'monthly',
    priority: 0.7,
    robots: 'index, follow',
    indexable: true,
    ogType: 'article',
    schemaType: 'Article',
    breadcrumb: 'Simulate order fulfillment',
    breadcrumbParent: { name: 'Learn', path: '/learn' },
    headline: 'How to Simulate an E-commerce Order Fulfillment Process',
    lastModified: CONTENT_DATE,
    publishedAt: CONTENT_DATE,
    updatedAt: CONTENT_DATE,
  },
  {
    path: '/learn/test-system-logic-before-implementation',
    title: 'Test System Logic Before Implementation — Developer Guide | Janut',
    description:
      'How developers can model and test system logic before writing code: state, branching, invariants, edge cases, traces, and AI-assisted MCP workflows.',
    changeFrequency: 'monthly',
    priority: 0.7,
    robots: 'index, follow',
    indexable: true,
    ogType: 'article',
    schemaType: 'Article',
    breadcrumb: 'Test system logic before coding',
    breadcrumbParent: { name: 'Learn', path: '/learn' },
    headline: 'How Developers Can Test System Logic Before Implementation',
    lastModified: CONTENT_DATE,
    publishedAt: CONTENT_DATE,
    updatedAt: CONTENT_DATE,
  },
  {
    path: '/learn/visualize-conditional-workflows',
    title: 'How to Visualize Complex Conditional Workflows | Janut',
    description:
      'Techniques for visualizing complex conditional workflows: branch labels, thresholds, multi-way decisions, swimlanes, and live invariant checks.',
    changeFrequency: 'monthly',
    priority: 0.7,
    robots: 'index, follow',
    indexable: true,
    ogType: 'article',
    schemaType: 'Article',
    breadcrumb: 'Visualize conditional workflows',
    breadcrumbParent: { name: 'Learn', path: '/learn' },
    headline: 'How to Visualize Complex Conditional Workflows',
    lastModified: CONTENT_DATE,
    publishedAt: CONTENT_DATE,
    updatedAt: CONTENT_DATE,
  },
  {
    path: '/docs',
    title: 'Documentation — Workflow Simulation & Modeling Guide | Janut',
    description:
      'Learn how to build flow models, run workflow simulations step by step, declare variables, write live invariants, share links, and record video.',
    changeFrequency: 'weekly',
    priority: 0.8,
    robots: 'index, follow',
    indexable: true,
    ogType: 'article',
    schemaType: 'TechArticle',
    breadcrumb: 'Documentation',
    headline: 'Janut Simulator documentation',
    lastModified: CONTENT_DATE,
  },
  {
    path: '/mcp',
    title: 'MCP Setup — Connect an AI Agent to Janut Simulator',
    description:
      'Connect Janut Simulator to ChatGPT, Claude, Claude Code, Cursor, or VS Code through the remote MCP server. Create, validate, and dry-run workflow models with AI.',
    changeFrequency: 'monthly',
    priority: 0.7,
    robots: 'index, follow',
    indexable: true,
    ogType: 'article',
    schemaType: 'TechArticle',
    breadcrumb: 'MCP setup',
    headline: 'Connect Janut Simulator to an AI Agent with MCP',
    lastModified: CONTENT_DATE,
  },
  {
    path: '/simulator',
    title: 'Workflow Simulation Workspace — Janut Simulator',
    description:
      'Open the browser workspace to draw a workflow, run the process step by step, inspect variables and invariants, and record or share a simulation.',
    changeFrequency: 'weekly',
    priority: 0.8,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'WebApplication',
    breadcrumb: 'Simulator',
    lastModified: CONTENT_DATE,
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
    path: '/profile',
    title: 'Your Profile — Janut Simulator',
    description:
      'View and update your Janut Simulator profile details, review connected sign-in methods, or permanently delete your account.',
    changeFrequency: 'monthly',
    priority: 0.1,
    robots: 'noindex, nofollow',
    indexable: false,
    ogType: 'website',
    schemaType: 'WebPage',
    breadcrumb: 'Profile',
  },
  {
    path: '/about',
    title: 'About Janut Simulator — Workflow & System Logic Modeling',
    description:
      'Janut Simulator is a browser-based workflow simulation and system logic modeling tool built by Tomdieu Ivan to make process behavior visible.',
    changeFrequency: 'monthly',
    priority: 0.6,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'AboutPage',
    breadcrumb: 'About',
    lastModified: CONTENT_DATE,
  },
  {
    path: '/faq',
    title: 'Janut Simulator FAQ — Workflow Simulation Tool Questions',
    description:
      'Answers about Janut Simulator: what it does, who it is for, free access, accounts, workflow simulation use cases, MCP, and discrete-event limits.',
    changeFrequency: 'monthly',
    priority: 0.7,
    robots: 'index, follow',
    indexable: true,
    ogType: 'website',
    schemaType: 'FAQPage',
    breadcrumb: 'FAQ',
    lastModified: CONTENT_DATE,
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

export interface JsonLdFaqItem {
  question: string;
  answer: string;
}

export interface JsonLdOptions {
  faqs?: ReadonlyArray<JsonLdFaqItem>;
}

export function buildJsonLd(
  page: SeoPage,
  baseUrl: string = SITE_URL,
  options: JsonLdOptions = {}
): Record<string, unknown> {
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
      'Visual workflow simulation tool for modeling processes, system logic, state, branches, loops, and invariants step by step.',
    publisher: { '@id': `${normalizedBase}/#organization` },
    inLanguage: 'en',
  };

  const appNode = {
    '@type': ['SoftwareApplication', 'WebApplication'],
    '@id': `${normalizedBase}/#app`,
    name: SITE_NAME,
    url: `${normalizedBase}/`,
    image: imageUrl,
    applicationCategory: 'DeveloperApplication',
    applicationSubCategory: 'Workflow simulation and system logic modeling',
    operatingSystem: 'Any (modern web browser)',
    browserRequirements: 'Requires a modern web browser with JavaScript enabled.',
    description:
      'Build workflows with actors, branches, loops, parallel paths, variables, and data stores on a canvas, then run the process step by step, test live invariants, and record or share the run.',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    isAccessibleForFree: true,
    featureList: [
      'Visual workflow simulation and process modeling',
      'Step-by-step token execution and execution trace',
      'Conditional branching, loops, and parallel fork/join paths',
      'Variables, data stores, and expression-based state updates',
      'Live invariants and start/end state checks',
      'HTTP request nodes with offline mock previews',
      'Share links with optional step bookmarks',
      '1080p WebM run recording',
      'Remote MCP server for AI agents',
    ],
    softwareHelp: {
      '@type': 'CreativeWork',
      url: `${normalizedBase}/docs`,
    },
    author: { '@type': 'Person', name: AUTHOR_NAME, url: AUTHOR_SITE_URL },
    publisher: { '@id': `${normalizedBase}/#organization` },
    isPartOf: { '@id': `${normalizedBase}/#website` },
    sameAs: [REPO_URL],
  };

  // The app node is on every page so that "about" references always resolve.
  const graph: Record<string, unknown>[] = [organizationNode, websiteNode, appNode];

  const isArticle = page.schemaType === 'Article' || page.schemaType === 'TechArticle';
  const isCollection = page.schemaType === 'CollectionPage';
  const isFaqPage = page.schemaType === 'FAQPage';
  const pageNodeType =
    page.schemaType === 'AboutPage' || page.schemaType === 'ContactPage'
      ? page.schemaType
      : isCollection
      ? 'CollectionPage'
      : 'WebPage';

  const webPageNode: Record<string, unknown> = {
    '@type': pageNodeType,
    '@id': `${pageUrl}#webpage`,
    name: page.title,
    description: page.description,
    url: pageUrl,
    inLanguage: 'en',
    isPartOf: { '@id': `${normalizedBase}/#website` },
    about: { '@id': `${normalizedBase}/#app` },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: imageUrl,
      width: OG_IMAGE_WIDTH,
      height: OG_IMAGE_HEIGHT,
    },
  };

  if (isCollection) {
    webPageNode.hasPart = SEO_PAGES.filter(
      (item) => item.path.startsWith('/learn/') && item.indexable !== false
    ).map((item) => ({
      '@type': 'Article',
      '@id': `${getAbsoluteUrl(item.path, normalizedBase)}#article`,
      name: item.headline || item.breadcrumb || item.title,
      url: getAbsoluteUrl(item.path, normalizedBase),
      description: item.description,
    }));
  }

  graph.push(webPageNode);

  if (isArticle) {
    const articleNode: Record<string, unknown> = {
      '@type': page.schemaType,
      '@id': `${pageUrl}#article`,
      headline: page.headline || page.breadcrumb || page.title,
      description: page.description,
      url: pageUrl,
      image: imageUrl,
      inLanguage: 'en',
      author: {
        '@type': 'Person',
        name: AUTHOR_NAME,
        url: AUTHOR_SITE_URL,
      },
      publisher: { '@id': `${normalizedBase}/#organization` },
      mainEntityOfPage: { '@id': `${pageUrl}#webpage` },
      isPartOf: { '@id': `${normalizedBase}/#website` },
      about: { '@id': `${normalizedBase}/#app` },
    };
    if (page.publishedAt || page.lastModified) {
      articleNode.datePublished = page.publishedAt || page.lastModified;
    }
    if (page.updatedAt || page.lastModified) {
      articleNode.dateModified = page.updatedAt || page.lastModified;
    }
    if (page.path.startsWith('/learn/')) {
      articleNode.articleSection = 'Guides';
    }
    graph.push(articleNode);
  }

  const faqItems = options.faqs?.length ? options.faqs : isFaqPage ? FAQ_ITEMS : undefined;
  if (faqItems && faqItems.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      url: pageUrl,
      name: page.title,
      description: page.description,
      inLanguage: 'en',
      isPartOf: { '@id': `${normalizedBase}/#website` },
      about: { '@id': `${normalizedBase}/#app` },
      mainEntity: faqItems.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
  }

  if (page.path !== '/' && page.breadcrumb) {
    const items: Record<string, unknown>[] = [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${normalizedBase}/`,
      },
    ];
    if (page.breadcrumbParent) {
      items.push({
        '@type': 'ListItem',
        position: 2,
        name: page.breadcrumbParent.name,
        item: getAbsoluteUrl(page.breadcrumbParent.path, normalizedBase),
      });
    }
    items.push({
      '@type': 'ListItem',
      position: items.length + 1,
      name: page.breadcrumb,
      item: pageUrl,
    });
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${pageUrl}#breadcrumb`,
      itemListElement: items,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
