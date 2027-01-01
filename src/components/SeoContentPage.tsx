'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Play, ShieldCheck, Sparkles } from 'lucide-react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { AuthModal } from './modals/AuthModal';
import { useAuthModal } from '../hooks/useAuthModal';
import type { ContentCard, ContentPage } from '../data/contentPages';

function CardGrid({ cards }: { cards: ContentCard[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {cards.map((card) => (
        <Link
          key={card.href}
          href={card.href}
          className="ds-card ds-card-hover p-5 flex flex-col group"
        >
          {card.eyebrow && <span className="ds-eyebrow mb-2">{card.eyebrow}</span>}
          <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-ink group-hover:text-accent transition-colors">
            {card.title}
          </h3>
          <p className="text-[13px] text-muted mt-2 leading-relaxed flex-1">{card.description}</p>
          <span className="mt-4 inline-flex items-center gap-1 text-[12px] font-medium text-accent">
            Read more
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      ))}
    </div>
  );
}

function Breadcrumbs({ page }: { page: ContentPage }) {
  const parts: Array<{ label: string; href?: string }> = [{ label: 'Home', href: '/' }];
  if (page.path.startsWith('/learn/')) {
    parts.push({ label: 'Learn', href: '/learn' });
  }
  parts.push({ label: page.h1 });

  return (
    <nav aria-label="Breadcrumb" className="text-[12px] text-faint">
      <ol className="flex flex-wrap items-center gap-1.5">
        {parts.map((part, index) => (
          <li key={`${part.label}-${index}`} className="flex items-center gap-1.5">
            {index > 0 && <span aria-hidden="true">/</span>}
            {part.href ? (
              <Link href={part.href} className="hover:text-ink transition-colors">
                {part.label}
              </Link>
            ) : (
              <span className="text-muted line-clamp-1" aria-current="page">
                {part.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export const SeoContentPage: React.FC<{ page: ContentPage }> = ({ page }) => {
  const auth = useAuthModal('signup');
  const isArticle = page.kind === 'article';

  return (
    <div className="min-h-screen bg-panel text-ink flex flex-col font-sans relative">
      <SiteHeader active={page.nav} onOpenAuthModal={auth.open} />

      {/* Hero */}
      <section className="border-b border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-12 sm:pt-10 sm:pb-16">
          <Breadcrumbs page={page} />
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-14 items-start">
            <div>
              <p className="ds-eyebrow mb-4">{page.eyebrow}</p>
              <h1
                className={`${
                  isArticle ? 'text-[34px] sm:text-[44px]' : 'text-[36px] sm:text-[50px]'
                } font-semibold tracking-[-0.035em] leading-[1.05] text-ink max-w-[22ch]`}
              >
                {page.h1}
              </h1>
              <p className="mt-5 text-[15px] sm:text-[16px] text-muted leading-relaxed max-w-[60ch]">
                {page.intro}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <Link href="/simulator" className="ds-btn ds-btn-primary ds-btn-lg">
                  <Play className="w-4 h-4 fill-current" />
                  <span>Open simulator</span>
                </Link>
                {page.templateId && (
                  <Link
                    href={`/simulator/${page.templateId}`}
                    className="ds-btn ds-btn-lg"
                  >
                    <span>{page.templateLabel || 'Open the example'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                <Link href="/docs" className="ds-btn ds-btn-ghost ds-btn-lg">
                  <span>Read the docs</span>
                </Link>
              </div>
              {page.ctaNote && <p className="mt-3 text-[12px] text-faint">{page.ctaNote}</p>}
            </div>

            <aside className="ds-card bg-subtle p-5 sm:p-6">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.08em] text-faint">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Quick answer</span>
              </div>
              <p className="mt-3 text-[14px] text-ink leading-relaxed">{page.quickAnswer}</p>
              <div className="mt-5 pt-4 border-t border-line flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-ok" />
                  Free in the browser
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-ok" />
                  No account needed to explore
                </span>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Main content */}
      <div className="flex-1">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
          {page.sections.map((section, index) => (
            <section
              key={section.heading}
              id={`section-${index + 1}`}
              className="pb-10 mb-10 border-b border-line last:border-b-0 last:mb-0 last:pb-0"
            >
              <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] leading-tight text-ink">
                {section.heading}
              </h2>

              {section.paragraphs?.map((paragraph) => (
                <p
                  key={paragraph}
                  className="mt-4 text-[15px] text-muted leading-[1.75]"
                >
                  {paragraph}
                </p>
              ))}

              {section.steps && (
                <ol className="mt-6 flex flex-col gap-3">
                  {section.steps.map((step, stepIndex) => (
                    <li
                      key={step.title}
                      className="flex gap-3 p-4 rounded-md bg-panel border border-line"
                    >
                      <span className="font-mono text-[11px] pt-0.5 w-6 shrink-0 text-accent">
                        {String(stepIndex + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium text-ink">{step.title}</div>
                        <div className="mt-0.5 text-[13px] text-muted leading-relaxed">
                          {step.detail}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              )}

              {section.bullets && (
                <ul className="mt-5 flex flex-col gap-2.5">
                  {section.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5 text-[14.5px] text-muted leading-relaxed">
                      <span className="mt-2 w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}

              {section.example && (
                <div className="mt-6 rounded-lg border border-line bg-subtle overflow-hidden">
                  {section.exampleTitle && (
                    <div className="px-4 py-3 border-b border-line text-[12px] font-medium text-ink">
                      {section.exampleTitle}
                    </div>
                  )}
                  <ol className="divide-y divide-line">
                    {section.example.map((line, lineIndex) => (
                      <li
                        key={line}
                        className="flex gap-3 px-4 py-2.5 text-[12.5px] font-mono text-muted"
                      >
                        <span className="text-faint w-4 shrink-0">{lineIndex + 1}</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {section.note && (
                <p className="mt-5 rounded-md border-l-2 border-accent bg-accent-soft/50 px-4 py-3 text-[13px] text-muted leading-relaxed">
                  {section.note}
                </p>
              )}
            </section>
          ))}

          {page.cards && page.cards.length > 0 && (
            <section className="pb-10 mb-10 border-b border-line">
              <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] leading-tight text-ink mb-6">
                {page.cardsHeading || 'Explore next'}
              </h2>
              <CardGrid cards={page.cards} />
            </section>
          )}

          {page.faq && page.faq.length > 0 && (
            <section className="pb-10 mb-10 border-b border-line">
              <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] leading-tight text-ink mb-6">
                Frequently asked questions
              </h2>
              <div className="flex flex-col gap-4">
                {page.faq.map((item) => (
                  <div key={item.question} className="ds-card p-5">
                    <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                      {item.question}
                    </h3>
                    <p className="text-[13.5px] text-muted mt-2 leading-relaxed">{item.answer}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {page.related && page.related.length > 0 && (
            <section>
              <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] leading-tight text-ink mb-6">
                {page.relatedHeading || 'Related reading'}
              </h2>
              <CardGrid cards={page.related} />
            </section>
          )}
        </div>
      </div>

      {/* CTA */}
      <section className="bg-ink text-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-16 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div>
            <h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.03em] leading-tight">
              {page.ctaTitle}
            </h2>
            <p className="text-[14px] text-white/60 mt-2 max-w-[52ch] leading-relaxed">
              {page.ctaBody}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => auth.open('signup')}
              className="ds-btn ds-btn-lg bg-white text-ink border-white hover:bg-white/90"
            >
              Create free account
            </button>
            <Link
              href={page.templateId ? `/simulator/${page.templateId}` : '/simulator'}
              className="ds-btn ds-btn-lg bg-transparent text-white border-white/25 hover:bg-white/10 hover:border-white/40"
            >
              {page.templateId ? 'Open example' : 'Open simulator'}
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
      <AuthModal isOpen={auth.isOpen} initialMode={auth.mode} onClose={auth.close} />
    </div>
  );
};
