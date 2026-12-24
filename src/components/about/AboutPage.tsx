import React, { useState } from 'react';
import { ArrowRight, BookOpen, Code, Layers, Mail, Play, Shield, Share2, Users, Video } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';

interface AboutPageProps {
  onOpenSimulator: () => void;
  onOpenAuthModal: (mode?: 'signin' | 'signup') => void;
  onNavigateDocs: () => void;
  onNavigateHome: () => void;
}

const FEATURES = [
  {
    icon: <Play className="w-4 h-4" />,
    title: 'Discrete-event simulation',
    body: 'Step token-by-token through actors, branches, loops, and ledgers. Every state change is visible and auditable.',
  },
  {
    icon: <Shield className="w-4 h-4" />,
    title: 'Live invariants',
    body: 'Write a rule such as “total fee + net = input” and watch it hold — or fail — on every single step.',
  },
  {
    icon: <Video className="w-4 h-4" />,
    title: '1080p video capture',
    body: 'Record the full run as a shareable .webm file so you can show exactly what happened, and when.',
  },
  {
    icon: <Share2 className="w-4 h-4" />,
    title: 'Link-based sharing',
    body: 'The whole model packs into a URL with an optional step bookmark. Anyone can view; only the owner can edit.',
  },
];

const TEAM = [
  {
    name: 'Ivan Tomdieu',
    role: 'Lead Architect & Creator',
    avatarColor: '#0284c7',
  },
];

export const AboutPage: React.FC<AboutPageProps> = ({
  onOpenSimulator,
  onOpenAuthModal,
  onNavigateDocs,
  onNavigateHome,
}) => {
  const { currentUser, isAuthenticated } = useAuthStore();
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastNotice(msg);
    setTimeout(() => {
      setToastNotice((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  return (
    <div className="min-h-screen bg-panel text-ink flex flex-col font-sans relative">
      {/* Toast */}
      {toastNotice && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 h-9 pl-3 pr-2 bg-ink text-white rounded-md shadow-lg text-[13px] max-w-[calc(100vw-32px)]">
          <ArrowRight className="w-4 h-4 text-[#6ee7a8] shrink-0" />
          <span className="truncate">{toastNotice}</span>
          <button
            onClick={() => setToastNotice(null)}
            className="p-1 rounded hover:bg-white/10 text-white/70 hover:text-white transition-colors"
            aria-label="Dismiss"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-panel/90 backdrop-blur-md border-b border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4">
          <button
            onClick={onNavigateHome}
            title="Return to Janut Simulator home"
            className="flex items-center gap-2.5 text-left shrink-0"
          >
            <span className="w-6 h-6 rounded-[6px] bg-ink text-white flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <rect x="1" y="1.5" width="4" height="4" rx="0.75" fill="currentColor" />
                <rect x="7" y="1.5" width="4" height="4" rx="0.75" stroke="currentColor" strokeWidth="1.1" />
                <rect x="4" y="7" width="4" height="3.5" rx="0.75" stroke="currentColor" strokeWidth="1.1" />
              </svg>
            </span>
            <span className="text-[15px] font-semibold tracking-tight">Janut</span>
            <span className="text-[10px] font-mono text-faint border border-line rounded px-1.5 py-0.5 leading-none">
              v4.0
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-[13px] text-muted">
            <button
              onClick={onNavigateHome}
              className="hover:text-ink transition-colors"
            >
              Home
            </button>
            <button
              onClick={onNavigateDocs}
              className="hover:text-ink transition-colors"
            >
              Documentation
            </button>
          </nav>

          <div className="flex items-center gap-2">
            {isAuthenticated && currentUser ? (
              <button onClick={onOpenSimulator} className="ds-btn ds-btn-primary ds-btn-sm">
                Open workspace
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <>
                <button onClick={() => onOpenAuthModal('signin')} className="ds-btn ds-btn-ghost ds-btn-sm">
                  Sign in
                </button>
                <button onClick={() => onOpenAuthModal('signup')} className="ds-btn ds-btn-primary ds-btn-sm">
                  Create account
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 pb-16 sm:pt-20 sm:pb-24">
          <div className="max-w-[56ch]">
            <p className="ds-eyebrow mb-5">About Janut Simulator</p>
            <h1 className="text-[40px] sm:text-[56px] font-semibold tracking-[-0.035em] leading-[1.03] text-ink">
              A visual flow and system logic modeler.
            </h1>
            <p className="mt-6 text-[16px] sm:text-[17px] text-muted leading-relaxed max-w-[46ch]">
              Build actors, branches, loops, and ledgers on a canvas — then step through each
              token, check the numbers, and record the run. Janut makes system behavior visible
              instead of inferred.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-2.5">
              <button onClick={onOpenSimulator} className="ds-btn ds-btn-primary ds-btn-lg">
                <Play className="w-4 h-4 fill-current" />
                <span>Launch simulator</span>
              </button>
              <button
                onClick={onNavigateDocs}
                className="ds-btn ds-btn-lg"
              >
                <BookOpen className="w-4 h-4" />
                <span>Read the guide</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* What it does */}
      <section id="what-it-does" className="py-16 sm:py-20 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-[54ch] mb-12">
            <p className="ds-eyebrow mb-2">What it does</p>
            <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight">
              Make the invisible visible.
            </h2>
            <p className="text-[14px] text-muted mt-3 leading-relaxed">
              Most testing tools tell you pass or fail. Janut shows you the path. You place nodes
              on a canvas, connect them with edges, give each a rule, and press play. Tokens move
              across edges step by step while balances and invariants update live.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((feature) => (
              <article
                key={feature.title}
                className="ds-card p-5 flex flex-col group"
              >
                <div className="text-muted mb-3 group-hover:text-accent transition-colors">
                  {feature.icon}
                </div>
                <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                  {feature.title}
                </h3>
                <p className="text-[13px] text-muted mt-2.5 leading-relaxed flex-1">
                  {feature.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-y border-line bg-subtle">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <div className="max-w-[54ch] mb-10">
            <p className="ds-eyebrow mb-2">How it works</p>
            <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight">
              Four steps from idea to recording.
            </h2>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                n: '01',
                title: 'Place nodes',
                detail: 'Drag actors, processes, decisions, loops, and data stores onto the canvas.',
              },
              {
                n: '02',
                title: 'Connect edges',
                detail: 'Draw arrows between ports. Add labels, conditions, and default branches.',
              },
              {
                n: '03',
                title: 'Step through',
                detail: 'Press play. Tokens travel edge by edge while state updates live.',
              },
              {
                n: '04',
                title: 'Record & share',
                detail: 'Export a 1080p video of the run, or copy a shareable URL link.',
              },
            ].map((step) => (
              <li key={step.n} className="flex gap-3 p-4 rounded-md bg-panel border border-line">
                <span className="font-mono text-[11px] pt-0.5 w-5 shrink-0 text-accent">
                  {step.n}
                </span>
                <div className="min-w-0">
                  <div className="font-medium text-ink">{step.title}</div>
                  <div className="mt-0.5 text-[12px] text-muted leading-relaxed">{step.detail}</div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Team */}
      <section id="team" className="py-16 sm:py-20 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-[54ch] mb-10">
            <p className="ds-eyebrow mb-2">Made by</p>
            <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight">
              One person, one vision.
            </h2>
          </div>

          <div className="flex gap-6 items-start">
            {TEAM.map((member) => (
              <article key={member.name} className="ds-card p-5 flex flex-col">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-semibold text-ink border border-line shrink-0 mb-4"
                  style={{ backgroundColor: member.avatarColor }}
                >
                  {member.name[0]}
                </div>
                <h3 className="text-[16px] font-semibold tracking-tight">{member.name}</h3>
                <p className="text-[13px] text-muted mt-1">{member.role}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-ink text-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-16 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div>
            <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight">
              Open a model and press play.
            </h2>
            <p className="text-[14px] text-white/60 mt-2 max-w-[48ch]">
              Create an account and build your first model from a blank canvas.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => onOpenAuthModal('signup')}
              className="ds-btn ds-btn-lg bg-white text-ink border-white hover:bg-white/90"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create account</span>
            </button>
            <button
              onClick={onOpenSimulator}
              className="ds-btn ds-btn-lg bg-transparent text-white border-white/25 hover:bg-white/10 hover:border-white/40"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Open simulator</span>
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line mt-auto">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-muted">
          <div className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-faint" />
            <span>Janut Simulator · Visual flow and system logic modeler</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              onClick={onNavigateDocs}
              className="inline-flex items-center gap-1.5 hover:text-ink transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Documentation & guide</span>
            </button>
            <a
              href="mailto:hello@janut.example"
              className="inline-flex items-center gap-1.5 hover:text-ink transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Get in touch</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
