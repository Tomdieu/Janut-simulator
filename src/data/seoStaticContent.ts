// Plain text that is baked into the HTML of each prerendered page.
// AI crawlers and other bots that do not run JavaScript read this text.
// React replaces it with the real page as soon as the app starts.
import { FAQ_ITEMS } from './faq';
import { SITE_DEFINITION, SITE_NAME } from './seoPages';

export interface StaticSection {
  heading: string;
  body: string;
}

export interface StaticPageContent {
  heading: string;
  intro: string;
  sections?: StaticSection[];
  bullets?: string[];
  /** Add the full question list below the intro. */
  showFaq?: boolean;
}

export const STATIC_CONTENT: Record<string, StaticPageContent> = {
  '/': {
    heading: 'Janut Simulator — visual flow and system logic modeler',
    intro: SITE_DEFINITION,
    sections: [
      {
        heading: 'What you can do with it',
        body: 'Place actors, processes, decisions, loops, and data stores on a canvas. Connect them with edges, give each node a rule, and press play. Tokens move edge by edge while variables, balances, and invariants update on every step.',
      },
      {
        heading: 'Who it is for',
        body: 'Engineers, analysts, and students who need to show how a process behaves, not only how it looks. Janut Simulator runs in the browser, is free to use, and needs no account to start.',
      },
    ],
    bullets: [
      'Visual workflow simulation with token stepping',
      'Live invariants that pass or fail on every step',
      'Variables and data stores with recorded state changes',
      'Share links with an optional step bookmark',
      '1080p WebM recording of a full run',
      'Ready-to-run examples for payments, inventory, orders, and APIs',
    ],
  },
  '/faq': {
    heading: 'Janut Simulator FAQ',
    intro: SITE_DEFINITION,
    showFaq: true,
  },
  '/about': {
    heading: 'About Janut Simulator',
    intro: `${SITE_NAME} is a visual flow and system logic modeler built by Tomdieu Ivan. The simulator runs in the browser, and an account is optional for saving and sharing models.`,
    sections: [
      {
        heading: 'Why it exists',
        body: 'Most testing tools report pass or fail. Janut shows the path. It makes system behaviour visible instead of inferred.',
      },
    ],
  },
  '/docs': {
    heading: 'Janut Simulator documentation',
    intro:
      'The user guide for Janut Simulator: build a flow model, declare variables, write live invariants, run a step-by-step workflow simulation, share a link, and export a video.',
  },
  '/contact': {
    heading: 'Contact Janut Simulator',
    intro:
      'Send feedback, report a bug, or ask a question about Janut Simulator by email, or open an issue on the GitHub repository.',
  },
  '/privacy': {
    heading: 'Janut Simulator privacy policy',
    intro:
      'How Janut Simulator handles data: guest work stays in browser storage, accounts are optional, and analytics are used to improve the tool.',
  },
  '/terms': {
    heading: 'Janut Simulator terms of service',
    intro:
      'The terms that cover your use of Janut Simulator, including user-created models, shared links, and free service availability.',
  },
};

const LINK_LABELS: Array<{ href: string; label: string }> = [
  { href: '/', label: 'Home' },
  { href: '/simulator', label: 'Open the simulator' },
  { href: '/workflow-simulation', label: 'Workflow simulation' },
  { href: '/process-simulation', label: 'Process simulation' },
  { href: '/system-logic-modeling', label: 'System logic modeling' },
  { href: '/learn', label: 'Guides' },
  { href: '/docs', label: 'Documentation' },
  { href: '/faq', label: 'FAQ' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Builds the static HTML block for one page. Returns an empty string when there is no text. */
export function buildStaticHtml(path: string): string {
  const content = STATIC_CONTENT[path];
  if (!content) return '';

  const parts: string[] = [];
  const wrap =
    'max-width:46rem;margin:0 auto;padding:40px 20px 56px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.6;';

  parts.push(`<div style="${wrap}">`);
  parts.push(
    `<h1 style="font-size:30px;line-height:1.15;letter-spacing:-0.02em;margin:0 0 16px;">${escapeHtml(
      content.heading
    )}</h1>`
  );
  parts.push(`<p style="margin:0 0 20px;">${escapeHtml(content.intro)}</p>`);

  if (content.sections) {
    for (const section of content.sections) {
      parts.push(`<h2 style="font-size:19px;margin:24px 0 8px;">${escapeHtml(section.heading)}</h2>`);
      parts.push(`<p style="margin:0 0 16px;">${escapeHtml(section.body)}</p>`);
    }
  }

  if (content.bullets) {
    parts.push('<ul style="margin:0 0 20px;padding-left:20px;">');
    for (const bullet of content.bullets) {
      parts.push(`<li>${escapeHtml(bullet)}</li>`);
    }
    parts.push('</ul>');
  }

  if (content.showFaq) {
    for (const item of FAQ_ITEMS) {
      parts.push(`<h2 style="font-size:19px;margin:24px 0 8px;">${escapeHtml(item.question)}</h2>`);
      parts.push(`<p style="margin:0 0 16px;">${escapeHtml(item.answer)}</p>`);
    }
  }

  parts.push('<nav aria-label="Site">');
  parts.push(
    LINK_LABELS.map(
      (link) => `<a href="${link.href}" style="margin-right:16px;">${escapeHtml(link.label)}</a>`
    ).join(' ')
  );
  parts.push('</nav>');
  parts.push('</div>');

  return parts.join('');
}
