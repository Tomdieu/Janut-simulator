import React from 'react';
import { Play, ArrowRight } from 'lucide-react';
import { FAQ_ITEMS } from '../../data/faq';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';

interface FaqPageProps {
  onOpenSimulator: () => void;
  onOpenAuthModal: (mode?: 'signin' | 'signup') => void;
  onNavigateDocs: () => void;
}

export const FaqPage: React.FC<FaqPageProps> = ({
  onOpenSimulator,
  onOpenAuthModal,
  onNavigateDocs,
}) => {
  return (
    <div className="min-h-screen bg-panel text-ink flex flex-col font-sans relative">
      <SiteHeader active="faq" onOpenAuthModal={onOpenAuthModal} />

      {/* Definition block. Crawlers and readers both get a plain answer first. */}
      <section className="border-b border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 pb-12 sm:pt-20 sm:pb-16">
          <div className="max-w-[58ch]">
            <p className="ds-eyebrow mb-5">Janut Simulator FAQ</p>
            <h1 className="text-[36px] sm:text-[48px] font-semibold tracking-[-0.035em] leading-[1.05] text-ink">
              What is Janut Simulator?
            </h1>
            <p className="mt-6 text-[16px] sm:text-[17px] text-muted leading-relaxed">
              Janut Simulator is a free, browser-based workflow simulation tool and process flow
              simulator. You draw actors, branches, loops, parallel paths, and data stores on a
              canvas, then run the process step by step to watch tokens, variables, and invariants
              change. It is built by Tomdieu Ivan for engineers, analysts, and students.
            </p>
            <p className="mt-4 text-[15px] text-muted leading-relaxed">
              Janut Simulator is not a video game. It is a diagram and simulation tool, and it has
              no link to titles with similar names, such as Janitor Simulator, Janusz Simulator, or
              Yandere Simulator.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-2.5">
              <button onClick={onOpenSimulator} className="ds-btn ds-btn-primary ds-btn-lg">
                <Play className="w-4 h-4 fill-current" />
                <span>Launch simulator</span>
              </button>
              <button onClick={onNavigateDocs} className="ds-btn ds-btn-lg">
                <span>Read the guide</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Questions */}
      <section className="py-14 sm:py-18 px-5 sm:px-8">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.03em] leading-tight mb-8">
            Common questions
          </h2>
          <dl className="flex flex-col gap-4">
            {FAQ_ITEMS.map((item) => (
              <div key={item.question} className="ds-card p-5">
                <dt className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                  {item.question}
                </dt>
                <dd className="text-[13.5px] text-muted mt-2 leading-relaxed">{item.answer}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-8 text-[13px] text-muted leading-relaxed">
            Still stuck? Open the{' '}
            <a href="/docs" className="text-accent hover:underline">
              user guide
            </a>{' '}
            or{' '}
            <a href="/contact" className="text-accent hover:underline">
              send feedback
            </a>
            .
          </p>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
};
