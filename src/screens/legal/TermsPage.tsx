'use client';

import React from 'react';
import Link from 'next/link';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';

interface TermsPageProps {
  onOpenAuthModal?: (mode?: 'signin' | 'signup') => void;
}

const LAST_UPDATED = 'December 24, 2026';

export const TermsPage: React.FC<TermsPageProps> = ({ onOpenAuthModal }) => {
  return (
    <div className="min-h-screen bg-panel text-ink flex flex-col font-sans">
      <SiteHeader active="terms" onOpenAuthModal={onOpenAuthModal} />

      <main className="flex-1 w-full max-w-3xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <p className="ds-eyebrow mb-2">Legal</p>
        <h1 className="text-[30px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-tight">
          Terms of Service
        </h1>
        <p className="text-[13px] text-muted mt-2">Last updated: {LAST_UPDATED}</p>

        <div className="mt-10 space-y-8 text-[14px] leading-relaxed text-ink/90">
          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">
              1. Acceptance of terms
            </h2>
            <p className="text-muted">
              By accessing or using Janut Simulator, you agree to these Terms of Service and our{' '}
              <Link href="/privacy" className="text-accent hover:underline">
                Privacy Policy
              </Link>
              . If you do not agree, please do not use the service.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">
              2. Service access
            </h2>
            <p className="text-muted">
              Janut Simulator is currently available without paid subscriptions or billing plans. We
              may update, add, or modify features as the product improves.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">
              3. Your content &amp; ownership
            </h2>
            <p className="text-muted">
              You retain ownership of the simulations, flowcharts, variables, expressions, and
              exports you create. When you publish a share link, you grant others permission to view
              and fork that shared copy inside Janut Simulator.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">
              4. Acceptable use
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-muted">
              <li>Do not attempt to disrupt, overload, or bypass security controls of the app.</li>
              <li>Do not use the service to store unlawful, harmful, or infringing content.</li>
              <li>Do not impersonate others or attempt to access accounts you do not own.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">
              5. Simulation accuracy &amp; disclaimer
            </h2>
            <p className="text-muted">
              Janut Simulator is provided &ldquo;as is&rdquo; without warranties of any kind.
              Simulations are modeling aids and should not be treated as certified financial, legal,
              medical, or safety-critical engineering advice without independent verification.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">
              6. Limitation of liability
            </h2>
            <p className="text-muted">
              To the maximum extent permitted by law, Janut Simulator and its creator are not liable
              for any indirect, incidental, or consequential damages arising from your use of the
              service or reliance on simulation results.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">7. Contact</h2>
            <p className="text-muted">
              Questions about these terms? Reach out through our{' '}
              <Link href="/contact" className="text-accent hover:underline">
                Contact page
              </Link>{' '}
              or email{' '}
              <a href="mailto:ivan.tomdieu@gmail.com" className="text-accent hover:underline">
                ivan.tomdieu@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};
