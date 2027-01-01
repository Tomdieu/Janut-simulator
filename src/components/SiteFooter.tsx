'use client';

import React from 'react';
import Link from 'next/link';
import { Layers } from 'lucide-react';

const PRODUCT_LINKS = [
  { href: '/workflow-simulation', label: 'Workflow simulation' },
  { href: '/process-simulation', label: 'Process simulation' },
  { href: '/system-logic-modeling', label: 'System logic modeling' },
  { href: '/learn', label: 'Guides' },
  { href: '/simulator', label: 'Simulator workspace' },
];

const USE_CASE_LINKS = [
  { href: '/use-cases/bank-transfer-simulation', label: 'Bank transfer simulation' },
  { href: '/use-cases/inventory-management-simulation', label: 'Inventory management simulation' },
  { href: '/use-cases/order-fulfillment-simulation', label: 'Order fulfillment simulation' },
];

const RESOURCE_LINKS = [
  { href: '/docs', label: 'Documentation' },
  { href: '/mcp', label: 'MCP setup' },
  { href: '/faq', label: 'FAQ' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

const LEGAL_LINKS = [
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
];

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: Array<{ href: string; label: string }>;
}) {
  return (
    <nav aria-label={title}>
      <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-faint mb-3">
        {title}
      </p>
      <ul className="flex flex-col gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-[12.5px] text-muted hover:text-ink transition-colors">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Shared footer for all public pages. */
export const SiteFooter: React.FC = () => {
  return (
    <footer className="border-t border-line bg-panel mt-auto">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-ink">
              <Layers className="w-4 h-4 text-faint shrink-0" />
              <span>Janut Simulator</span>
            </div>
            <p className="mt-3 text-[12.5px] text-muted leading-relaxed max-w-[30ch]">
              Visual workflow and process simulation for modeling system logic, running steps, and
              testing invariants in the browser.
            </p>
          </div>
          <FooterColumn title="Product" links={PRODUCT_LINKS} />
          <FooterColumn title="Use cases" links={USE_CASE_LINKS} />
          <div className="flex flex-col gap-7">
            <FooterColumn title="Resources" links={RESOURCE_LINKS} />
            <FooterColumn title="Legal" links={LEGAL_LINKS} />
          </div>
        </div>

        <div className="mt-9 pt-5 border-t border-line flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[12px] text-muted">
          <span>© {new Date().getFullYear()} Janut Simulator · Workflow simulation and system logic modeling</span>
          <span className="text-faint">Free to use in the browser</span>
        </div>
      </div>
    </footer>
  );
};
