'use client';

import React from 'react';
import Link from 'next/link';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';

interface LegalPageProps {
  onOpenAuthModal?: (mode?: 'signin' | 'signup') => void;
}

const LAST_UPDATED = 'December 24, 2026';

export const PrivacyPage: React.FC<LegalPageProps> = ({ onOpenAuthModal }) => {
  return (
    <div className="min-h-screen bg-panel text-ink flex flex-col font-sans">
      <SiteHeader active="privacy" onOpenAuthModal={onOpenAuthModal} />

      <main className="flex-1 w-full max-w-3xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <p className="ds-eyebrow mb-2">Legal</p>
        <h1 className="text-[30px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-tight">
          Privacy Policy
        </h1>
        <p className="text-[13px] text-muted mt-2">Last updated: {LAST_UPDATED}</p>

        <div className="mt-10 space-y-8 text-[14px] leading-relaxed text-ink/90">
          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">1. Overview</h2>
            <p className="text-muted">
              Janut Simulator (&ldquo;Janut&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) helps you build,
              simulate, and share visual flow models. This policy explains what data we collect, how
              we use it, and the choices you have.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">
              2. Information we collect
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-muted">
              <li>
                <strong className="text-ink">Account details:</strong> If you create an account, our
                authentication provider (Google or GitHub, through NextAuth) processes your email address, name, and sign-in
                method so you can access your saved simulations.
              </li>
              <li>
                <strong className="text-ink">Simulation content:</strong> Models, variables,
                invariants, and share links you save are stored in our database or locally
                in your browser (<code>localStorage</code>) when using guest mode.
              </li>
              <li>
                <strong className="text-ink">Product analytics:</strong> When configured, we use
                PostHog to understand feature usage and catch runtime errors so we can improve
                reliability. We do not sell your personal information.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">
              3. How we use information
            </h2>
            <p className="text-muted">
              We use your information only to operate Janut Simulator, save and sync your models,
              serve public share links you choose to publish, respond to support messages, and keep
              the service secure and reliable.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">
              4. Shared links &amp; local data
            </h2>
            <p className="text-muted">
              If you publish a public share link for a simulation, anyone with that link can view and
              fork a copy of the model. Unpublishing the link revokes public access. Models created in
              guest mode remain in your browser until you clear site data.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">
              5. Video recordings &amp; exports
            </h2>
            <p className="text-muted">
              Simulation videos and JSON exports are generated directly in your browser. We do not
              upload your recorded video files to our servers.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">
              6. Data retention &amp; deletion
            </h2>
            <p className="text-muted">
              You can delete any saved simulation at any time from your dashboard, and you can
              permanently delete your account and associated profile data from your{' '}
              <Link href="/profile" className="text-accent hover:underline">
                Profile page
              </Link>
              . You can also request deletion via the{' '}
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

          <section className="space-y-2.5">
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">7. Changes</h2>
            <p className="text-muted">
              We may update this Privacy Policy as Janut Simulator evolves. Significant changes will
              be reflected by updating the &ldquo;Last updated&rdquo; date above.
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};
