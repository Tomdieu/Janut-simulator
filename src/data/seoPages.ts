// Single list of pages for SEO and the sitemap.
// To add a page: add an entry here. The sitemap generator loops this list and
// the app uses the same titles and descriptions for the meta tags.

export interface SeoPage {
  path: string;
  title: string;
  description: string;
  changeFrequency?: 'daily' | 'weekly' | 'monthly';
  priority?: number;
}

export const SITE_URL = 'https://janut-simulator.vercel.app';

export const SEO_PAGES: SeoPage[] = [
  {
    path: '/',
    title: 'Janut Simulator — Visual Flow and System Logic Modeler',
    description:
      'Build actors, branches, loops, and ledgers on a canvas, then step through every token, check live invariants, and record the run as video.',
    changeFrequency: 'weekly',
    priority: 1.0,
  },
  {
    path: '/docs',
    title: 'Documentation & User Guide — Janut Simulator',
    description:
      'Learn how to build models, run simulations, write invariants, share links, fork examples, and record videos in Janut Simulator.',
    changeFrequency: 'weekly',
    priority: 0.8,
  },
  {
    path: '/simulator',
    title: 'Simulator Workspace — Janut Simulator',
    description:
      'Open the Janut Simulator workspace to edit flowcharts, step through execution, check state, and record simulation videos.',
    changeFrequency: 'weekly',
    priority: 0.8,
  },
  {
    path: '/dashboard',
    title: 'Dashboard — Janut Simulator',
    description:
      'Open, duplicate, or delete the simulations saved to your Janut Simulator account, or start a new model from a blank canvas.',
    changeFrequency: 'weekly',
    priority: 0.5,
  },
  {
    path: '/about',
    title: 'About — Janut Simulator',
    description:
      'Janut Simulator is a visual flow and system logic modeler that makes system behavior visible step by step.',
    changeFrequency: 'monthly',
    priority: 0.6,
  },
  {
    path: '/contact',
    title: 'Contact — Janut Simulator',
    description:
      'Send feedback, report bugs, or ask questions about Janut Simulator.',
    changeFrequency: 'monthly',
    priority: 0.5,
  },
  {
    path: '/privacy',
    title: 'Privacy Policy — Janut Simulator',
    description:
      'Learn what data Janut Simulator collects, how it is stored, and the choices you have.',
    changeFrequency: 'monthly',
    priority: 0.3,
  },
  {
    path: '/terms',
    title: 'Terms of Service — Janut Simulator',
    description:
      'Read the terms governing your use of Janut Simulator.',
    changeFrequency: 'monthly',
    priority: 0.3,
  },
];
