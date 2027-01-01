import React from 'react';
import Link from 'next/link';
import { ArrowRight, Compass, Home, Plus } from 'lucide-react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

export interface NotFoundAction {
  href: string;
  label: string;
  primary?: boolean;
  icon?: 'home' | 'simulator' | 'guides';
}

interface NotFoundViewProps {
  code: string;
  eyebrow: string;
  title: string;
  description: string;
  actions: NotFoundAction[];
  hints?: string[];
}

function ActionIcon({ icon }: { icon?: NotFoundAction['icon'] }) {
  if (icon === 'home') return <Home className="w-4 h-4" />;
  if (icon === 'simulator') return <Plus className="w-4 h-4" />;
  if (icon === 'guides') return <Compass className="w-4 h-4" />;
  return null;
}

/** Small flow diagram that shows a path that stops at a missing node. */
function BrokenFlowArt() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-line bg-canvas">
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage: 'radial-gradient(circle, #d0d0d3 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
        aria-hidden="true"
      />
      <svg
        viewBox="0 0 440 210"
        className="relative w-full h-auto"
        role="img"
        aria-label="A flow path that stops before a missing node"
      >
        {/* edges */}
        <path d="M112 105 H176" stroke="#9a9aa2" strokeWidth="2" />
        <path d="M292 105 H324" stroke="#c8251a" strokeWidth="2" strokeDasharray="6 6" />
        <circle cx="176" cy="105" r="4" fill="#0b6cf0" />
        <circle cx="292" cy="105" r="4" fill="#9a9aa2" />

        {/* start node */}
        <rect x="28" y="77" width="84" height="56" rx="10" fill="#ffffff" stroke="#18181b" strokeWidth="1.5" />
        <rect x="44" y="96" width="52" height="6" rx="3" fill="#18181b" />
        <rect x="44" y="108" width="34" height="6" rx="3" fill="#d0d0d3" />

        {/* process node */}
        <rect x="204" y="77" width="88" height="56" rx="10" fill="#ffffff" stroke="#0b6cf0" strokeWidth="1.5" />
        <circle cx="222" cy="98" r="5" fill="#0b6cf0" />
        <rect x="234" y="95" width="42" height="6" rx="3" fill="#18181b" />
        <rect x="222" y="111" width="54" height="6" rx="3" fill="#d0d0d3" />

        {/* missing node */}
        <rect
          x="328"
          y="77"
          width="96"
          height="56"
          rx="10"
          fill="#fcebe9"
          stroke="#c8251a"
          strokeWidth="1.5"
          strokeDasharray="5 5"
        />
        <text
          x="376"
          y="111"
          textAnchor="middle"
          fontSize="15"
          fontWeight="600"
          fill="#c8251a"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          missing
        </text>
      </svg>
    </div>
  );
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({
  code,
  eyebrow,
  title,
  description,
  actions,
  hints,
}) => {
  return (
    <div className="min-h-screen bg-panel text-ink flex flex-col font-sans">
      <SiteHeader />
      <main className="flex-1">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] gap-10 lg:gap-14 items-center">
            <div>
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-faint">
                {code} · {eyebrow}
              </p>
              <h1 className="mt-3 text-[32px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.1] text-ink">
                {title}
              </h1>
              <p className="mt-4 text-[15px] text-muted leading-relaxed max-w-[52ch]">
                {description}
              </p>

              {hints && hints.length > 0 && (
                <ul className="mt-5 space-y-1.5 text-[13px] text-muted">
                  {hints.map((hint) => (
                    <li key={hint} className="flex items-start gap-2">
                      <span className="mt-[7px] size-1.5 rounded-full bg-faint shrink-0" aria-hidden="true" />
                      <span>{hint}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-8 flex flex-wrap gap-2.5">
                {actions.map((action) =>
                  action.primary ? (
                    <Link
                      key={action.href}
                      href={action.href}
                      className="ds-btn ds-btn-primary ds-btn-lg"
                    >
                      <ActionIcon icon={action.icon} />
                      <span>{action.label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <Link key={action.href} href={action.href} className="ds-btn ds-btn-lg">
                      <ActionIcon icon={action.icon} />
                      <span>{action.label}</span>
                    </Link>
                  )
                )}
              </div>
            </div>

            <BrokenFlowArt />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
};
