import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Share2,
  Shield,
  Layers,
  ArrowRight,
  Video,
  Lock,
  Unlock,
  CheckCircle2,
  Copy,
  Plus,
  FolderOpen,
  AlertTriangle,
  X,
  LogIn,
  LogOut,
  UserPlus,
  Trash2,
  BookOpen,
  ChevronDown,
} from 'lucide-react';
import { TEMPLATES } from '../../data/defaultTemplates';
import { useAuthStore } from '../../store/useAuthStore';
import { useSimulationsStore } from '../../store/useSimulationsStore';
import { Scene } from '../../types/flow';

interface LandingPageProps {
  onOpenSimulator: (sceneId?: string) => void;
  onOpenAuthModal: (mode?: 'signin' | 'signup') => void;
  onOpenSimulationsManager?: () => void;
  onNavigateDocs?: () => void;
}

const TRACE_STEPS = [
  {
    n: '01',
    title: 'Alice starts a transfer',
    detail: 'Actor sends $250 to Bob from her $500 account',
  },
  {
    n: '02',
    title: 'Funds check passes',
    detail: 'Alice holds at least $250 · true branch',
  },
  {
    n: '03',
    title: 'Debit and credit post together',
    detail: 'Fork sends -$250 and +$250 in the same step',
    active: true,
  },
  {
    n: '04',
    title: 'Join, ledger, receipt',
    detail: 'Alice $250 · Bob $350 · total $600 unchanged',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenSimulator,
  onOpenAuthModal,
  onNavigateDocs,
}) => {
  const { currentUser, isAuthenticated, logout } = useAuthStore();
  const {
    getUserSimulations,
    deleteSimulation,
    duplicateSimulation,
    createBlankSimulation,
  } = useSimulationsStore();

  const userSimulations = currentUser ? getUserSimulations(currentUser.id) : [];

  const [showcaseTab, setShowcaseTab] = useState<'examples' | 'my_simulations'>('examples');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toastNotice, setToastNotice] = useState<string | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [accountMenuOpen]);

  useEffect(() => {
    if (!isAuthenticated) setAccountMenuOpen(false);
  }, [isAuthenticated]);

  const showToast = (msg: string) => {
    setToastNotice(msg);
    setTimeout(() => {
      setToastNotice((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleLaunchExample = (templateId: string) => {
    onOpenSimulator(templateId);
  };

  const handleDeleteSimulation = (sim: Scene) => {
    if (!currentUser) return;
    const res = deleteSimulation(sim.id, currentUser.id);
    if (res.success) {
      showToast(`Simulation "${sim.title}" has been deleted.`);
      setDeletingId(null);
    } else {
      showToast(res.error || 'Could not delete simulation.');
    }
  };

  const handleDuplicate = (sim: Scene) => {
    if (!currentUser) {
      onOpenAuthModal('signin');
      return;
    }
    duplicateSimulation(sim, currentUser);
    showToast(`Duplicated "${sim.title}" to your library.`);
    setShowcaseTab('my_simulations');
  };

  const handleCreateNew = () => {
    if (!currentUser) {
      onOpenAuthModal('signup');
      return;
    }
    const blank = createBlankSimulation(currentUser, 'My Custom Architecture', 'process');
    onOpenSimulator(blank.id);
  };

  const scrollToExamples = (tab: 'examples' | 'my_simulations') => {
    setShowcaseTab(tab);
    const el = document.getElementById('examples');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-panel text-ink flex flex-col font-sans relative">
      {/* Toast */}
      {toastNotice && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 h-9 pl-3 pr-2 bg-ink text-white rounded-md shadow-lg text-[13px] max-w-[calc(100vw-32px)]">
          <CheckCircle2 className="w-4 h-4 text-[#6ee7a8] shrink-0" />
          <span className="truncate">{toastNotice}</span>
          <button
            onClick={() => setToastNotice(null)}
            className="p-1 rounded hover:bg-white/10 text-white/70 hover:text-white transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-panel/90 backdrop-blur-md border-b border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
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
            <a href="#examples" className="hover:text-ink transition-colors">Examples</a>
            {onNavigateDocs && (
              <button onClick={onNavigateDocs} className="hover:text-ink transition-colors">
                Documentation
              </button>
            )}
            <a href="#access-rules" className="hover:text-ink transition-colors">Access</a>
            <a href="#capabilities" className="hover:text-ink transition-colors">Capabilities</a>
          </nav>

          <div className="flex items-center gap-2">
            {isAuthenticated && currentUser ? (
              <>
                <button onClick={() => onOpenSimulator()} className="ds-btn ds-btn-primary ds-btn-sm">
                  Open workspace
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <div className="relative" ref={accountMenuRef}>
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((open) => !open)}
                    aria-haspopup="menu"
                    aria-expanded={accountMenuOpen}
                    className="inline-flex items-center gap-2 h-8 pl-1.5 pr-2 rounded-md border border-line hover:bg-inset transition-colors"
                  >
                    <span
                      className="w-6 h-6 rounded-full border border-line flex items-center justify-center text-[11px] font-semibold text-ink"
                      style={{ backgroundColor: currentUser.avatarColor }}
                    >
                      {currentUser.name[0]}
                    </span>
                    <span className="hidden sm:inline text-[13px] font-medium max-w-[120px] truncate">
                      {currentUser.name}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-muted transition-transform ${
                        accountMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {accountMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-full mt-2 w-60 ds-card bg-panel shadow-[0_1px_2px_rgba(0,0,0,0.04),0_16px_40px_-12px_rgba(0,0,0,0.22)] p-1.5 z-50"
                    >
                      <div className="px-2.5 py-2 mb-1">
                        <p className="text-[13px] font-medium text-ink truncate">
                          {currentUser.name}
                        </p>
                        <p className="text-[11.5px] text-muted truncate">{currentUser.email}</p>
                      </div>
                      <div className="h-px bg-line my-1" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          scrollToExamples('my_simulations');
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 h-9 rounded-md text-[13px] text-ink hover:bg-inset transition-colors text-left"
                      >
                        <FolderOpen className="w-3.5 h-3.5 text-muted" />
                        <span>My simulations</span>
                        <span className="ml-auto font-mono text-[11px] text-faint">
                          {userSimulations.length}
                        </span>
                      </button>
                      <div className="h-px bg-line my-1" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 h-9 rounded-md text-[13px] text-ink hover:bg-inset transition-colors text-left"
                      >
                        <LogOut className="w-3.5 h-3.5 text-muted" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <button
                  onClick={() => onOpenAuthModal('signin')}
                  className="ds-btn ds-btn-ghost ds-btn-sm"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign in</span>
                </button>
                <button
                  onClick={() => onOpenAuthModal('signup')}
                  className="ds-btn ds-btn-primary ds-btn-sm"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Create account</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 pb-16 sm:pt-20 sm:pb-24 grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-16 items-center">
          <div>
            <p className="ds-eyebrow mb-5">Discrete-event flow simulator</p>
            <h1 className="text-[40px] sm:text-[56px] font-semibold tracking-[-0.035em] leading-[1.03] text-ink">
              See what your system
              <br />
              actually does.
            </h1>
            <p className="mt-6 text-[16px] sm:text-[17px] text-muted leading-relaxed max-w-[46ch]">
              A test tells you pass or fail. Janut shows the path. Build actors, branches,
              loops and ledgers, then step through each token, check the numbers, and
              record the run.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-2.5">
              <button onClick={() => onOpenSimulator()} className="ds-btn ds-btn-primary ds-btn-lg">
                <Play className="w-4 h-4 fill-current" />
                <span>Launch simulator</span>
              </button>
              {isAuthenticated && (
                <button
                  onClick={() => scrollToExamples('my_simulations')}
                  className="ds-btn ds-btn-lg"
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>My simulations ({userSimulations.length})</span>
                </button>
              )}
              <a
                href="#examples"
                onClick={() => setShowcaseTab('examples')}
                className="ds-btn ds-btn-ghost ds-btn-lg"
              >
                <span>Explore live examples</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            <dl className="mt-10 pt-6 border-t border-line grid grid-cols-2 sm:grid-cols-4 gap-5">
              {[
                ['6', 'Preset architectures'],
                ['9', 'Node types'],
                ['1080p', 'Video capture'],
                ['0', 'Backend required'],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="sr-only">{label}</dt>
                  <dd className="text-[22px] font-semibold tracking-tight leading-none">{value}</dd>
                  <dd className="mt-1.5 text-[12px] text-muted">{label}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Signature: live trace panel */}
          <div className="ds-card overflow-hidden bg-panel">
            <div className="flex items-center justify-between px-4 h-11 border-b border-line">
              <div className="flex items-center gap-2 text-[13px] font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                <span>Trace</span>
                <span className="text-faint font-normal">· Bank transfer</span>
              </div>
              <span className="ds-badge">12 steps</span>
            </div>

            {/* Flow strip */}
            <div className="px-4 py-5 bg-subtle border-b border-line">
              <div className="flex items-center gap-2 text-[11px] font-mono text-muted">
                <span className="flex-1 min-w-0 h-9 px-2 rounded-md border border-line bg-panel flex items-center justify-center truncate">
                  Alice $500
                </span>
                <span className="w-5 h-px bg-line-strong shrink-0 relative">
                  <span
                    className="absolute -top-[3px] left-0 w-[7px] h-[7px] rounded-full bg-accent"
                    style={{ animation: 'trace-run 2.8s cubic-bezier(0.4, 0, 0.2, 1) infinite' }}
                  />
                </span>
                <span className="flex-1 min-w-0 h-9 px-2 rounded-md border border-line bg-panel flex items-center justify-center truncate">
                  Send $250
                </span>
                <span className="w-5 h-px bg-line-strong shrink-0" />
                <span
                  className="flex-1 min-w-0 h-9 px-2 rounded-md border bg-panel flex items-center justify-center truncate"
                  style={{ borderColor: '#bcd6fb', color: 'var(--color-accent)' }}
                >
                  Debit + Credit
                </span>
                <span className="w-5 h-px bg-line-strong shrink-0" />
                <span className="flex-1 min-w-0 h-9 px-2 rounded-md border border-line bg-panel flex items-center justify-center truncate">
                  Bob $350
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-faint">
                <span>$600 total</span>
                <span>one step</span>
                <span className="text-ok">$250 + $350 = $600 ✓</span>
              </div>
            </div>

            {/* Step ledger */}
            <ol className="divide-y divide-line">
              {TRACE_STEPS.map((step) => (
                <li
                  key={step.n}
                  className={`flex gap-3 px-4 py-3.5 text-[13px] ${
                    step.active ? 'bg-accent-soft/60' : ''
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] pt-0.5 w-5 shrink-0 ${
                      step.active ? 'text-accent' : 'text-faint'
                    }`}
                  >
                    {step.n}
                  </span>
                  <div className="min-w-0">
                    <div className="font-medium text-ink flex items-center gap-2">
                      {step.title}
                      {step.active && (
                        <span className="ds-badge ds-badge-accent">Active</span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[12px] text-muted font-mono truncate">
                      {step.detail}
                    </div>
                  </div>
                </li>
              ))}
            </ol>

            <div className="flex items-center justify-between px-4 h-11 border-t border-line text-[12px]">
              <span className="text-muted font-mono">step 6 of 12</span>
              <button
                onClick={() => handleLaunchExample('bank-transfer-parallel')}
                className="inline-flex items-center gap-1 font-medium text-accent hover:text-accent-hover transition-colors"
              >
                Open this model
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Examples & My Simulations */}
      <section id="examples" className="py-16 sm:py-20 px-5 sm:px-8 w-full">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-5">
            <div>
              <p className="ds-eyebrow mb-2">Library</p>
              <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight">
                {showcaseTab === 'my_simulations'
                  ? 'My saved simulations'
                  : 'Ready-to-run simulations'}
              </h2>
              <p className="text-[14px] text-muted mt-2 max-w-[52ch] leading-relaxed">
                {showcaseTab === 'my_simulations'
                  ? 'Open, duplicate, or delete the models saved to your account.'
                  : 'Anyone can step through and record these models. Sign in as owner, or fork one to make it yours.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="ds-tabs">
                <button
                  onClick={() => setShowcaseTab('examples')}
                  data-active={showcaseTab === 'examples'}
                  className="ds-tab"
                >
                  Examples ({TEMPLATES.length})
                </button>
                <button
                  onClick={() => {
                    if (!isAuthenticated) {
                      onOpenAuthModal('signin');
                    } else {
                      setShowcaseTab('my_simulations');
                    }
                  }}
                  data-active={showcaseTab === 'my_simulations'}
                  className="ds-tab"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>My simulations</span>
                  {isAuthenticated && (
                    <span className="font-mono text-[11px] text-faint">
                      {userSimulations.length}
                    </span>
                  )}
                </button>
              </div>

              {isAuthenticated && (
                <button onClick={handleCreateNew} className="ds-btn ds-btn-sm">
                  <Plus className="w-3.5 h-3.5" />
                  <span>New simulation</span>
                </button>
              )}
            </div>
          </div>

          {showcaseTab === 'examples' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {TEMPLATES.map((tpl) => (
                <article key={tpl.id} className="ds-card ds-card-hover p-5 flex flex-col group">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="ds-badge">{tpl.flowchartType} flowchart</span>
                    <span className="text-[12px] text-faint">
                      {tpl.ownerName || 'Ivan Tomdieu'}
                    </span>
                  </div>

                  <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-ink">
                    {tpl.title}
                  </h3>
                  <p className="text-[13px] text-muted mt-1.5 leading-relaxed flex-1">
                    {tpl.description}
                  </p>

                  <dl className="mt-5 grid grid-cols-3 border border-line rounded-md divide-x divide-line bg-subtle">
                    <div className="px-3 py-2.5">
                      <dt className="text-[11px] text-faint">Nodes</dt>
                      <dd className="text-[13px] font-medium font-mono mt-0.5">{tpl.nodes.length}</dd>
                    </div>
                    <div className="px-3 py-2.5">
                      <dt className="text-[11px] text-faint">Edges</dt>
                      <dd className="text-[13px] font-medium font-mono mt-0.5">{tpl.edges.length}</dd>
                    </div>
                    <div className="px-3 py-2.5">
                      <dt className="text-[11px] text-faint">Access</dt>
                      <dd className="text-[13px] font-medium mt-0.5 flex items-center gap-1 text-ok">
                        <Unlock className="w-3 h-3" />
                        <span>Public</span>
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 pt-4 border-t border-line flex items-center justify-between">
                    <span className="text-[12px] text-faint font-mono">
                      {tpl.invariants?.length
                        ? `${tpl.invariants.length} invariants`
                        : 'No invariants'}
                    </span>
                    <button
                      onClick={() => handleLaunchExample(tpl.id)}
                      className="ds-btn ds-btn-sm"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Open simulation</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {showcaseTab === 'my_simulations' && (
            <div>
              {!isAuthenticated ? (
                <div className="ds-card border-dashed py-16 px-6 text-center">
                  <Lock className="w-6 h-6 text-faint mx-auto mb-4" />
                  <h3 className="text-[17px] font-semibold">Sign in to see your simulations</h3>
                  <p className="text-[13px] text-muted max-w-[44ch] mx-auto mt-1.5">
                    Sign in to open, duplicate, or delete the models saved to your account.
                  </p>
                  <div className="flex items-center justify-center gap-2 mt-6">
                    <button onClick={() => onOpenAuthModal('signin')} className="ds-btn">
                      Sign in
                    </button>
                    <button onClick={() => onOpenAuthModal('signup')} className="ds-btn ds-btn-primary">
                      Create account
                    </button>
                  </div>
                </div>
              ) : userSimulations.length === 0 ? (
                <div className="ds-card border-dashed py-16 px-6 text-center">
                  <FolderOpen className="w-6 h-6 text-faint mx-auto mb-4" />
                  <h3 className="text-[17px] font-semibold">No saved simulations yet</h3>
                  <p className="text-[13px] text-muted max-w-[46ch] mx-auto mt-1.5">
                    Start with a blank canvas, or fork an example to own a copy you can edit.
                  </p>
                  <div className="flex items-center justify-center gap-2 mt-6">
                    <button onClick={handleCreateNew} className="ds-btn ds-btn-primary">
                      <Plus className="w-3.5 h-3.5" />
                      <span>New simulation</span>
                    </button>
                    <button onClick={() => setShowcaseTab('examples')} className="ds-btn">
                      Browse examples
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {userSimulations.map((sim) => {
                    const isDeletingThis = deletingId === sim.id;

                    return (
                      <article key={sim.id} className="ds-card ds-card-hover p-5 flex flex-col">
                        <div className="flex items-center justify-between gap-2 mb-4">
                          <span className="ds-badge">{sim.flowchartType} flowchart</span>
                          <span className="ds-badge ds-badge-ok">
                            <Unlock className="w-2.5 h-2.5" />
                            <span>Yours</span>
                          </span>
                        </div>

                        <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-ink">
                          {sim.title}
                        </h3>
                        {sim.subtitle && (
                          <p className="text-[13px] font-medium text-ink/80 mt-1">{sim.subtitle}</p>
                        )}
                        {sim.description && (
                          <p className="text-[13px] text-muted mt-1.5 leading-relaxed line-clamp-2 flex-1">
                            {sim.description}
                          </p>
                        )}

                        <dl className="mt-5 grid grid-cols-3 border border-line rounded-md divide-x divide-line bg-subtle">
                          <div className="px-3 py-2.5">
                            <dt className="text-[11px] text-faint">Nodes</dt>
                            <dd className="text-[13px] font-medium font-mono mt-0.5">
                              {sim.nodes?.length || 0}
                            </dd>
                          </div>
                          <div className="px-3 py-2.5">
                            <dt className="text-[11px] text-faint">Edges</dt>
                            <dd className="text-[13px] font-medium font-mono mt-0.5">
                              {sim.edges?.length || 0}
                            </dd>
                          </div>
                          <div className="px-3 py-2.5">
                            <dt className="text-[11px] text-faint">Access</dt>
                            <dd className="text-[13px] font-medium mt-0.5 flex items-center gap-1 text-ok">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Full edit</span>
                            </dd>
                          </div>
                        </dl>

                        <div className="mt-5 pt-4 border-t border-line flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDuplicate(sim)}
                              title="Duplicate simulation"
                              className="ds-icon-btn"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingId(isDeletingThis ? null : sim.id)}
                              title="Delete simulation"
                              className={`ds-icon-btn ${
                                isDeletingThis ? 'text-danger bg-danger-soft' : 'hover:text-danger'
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            onClick={() => onOpenSimulator(sim.id)}
                            className="ds-btn ds-btn-primary ds-btn-sm"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Open simulation</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {isDeletingThis && (
                          <div className="mt-4 p-3 rounded-md bg-danger-soft border border-[#f2c2be] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start gap-2 text-[12px] text-danger">
                              <AlertTriangle className="w-4 h-4 shrink-0 mt-px" />
                              <span>
                                Delete <strong>“{sim.title}”</strong> from your library?
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => setDeletingId(null)}
                                className="ds-btn ds-btn-sm"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => handleDeleteSimulation(sim)}
                                className="ds-btn ds-btn-danger ds-btn-sm"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Access rules */}
      <section id="access-rules" className="border-y border-line bg-subtle">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <div className="max-w-[58ch] mb-10">
            <p className="ds-eyebrow mb-2">Access & ownership</p>
            <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight">
              Anyone can run it. Only the owner changes it.
            </h2>
            <p className="text-[14px] text-muted mt-3 leading-relaxed">
              Every simulation opens from a link or the library. Viewers get the full run.
              Edit rights stay with the author.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 border border-line rounded-lg overflow-hidden bg-panel">
            <div className="p-6 sm:p-8 md:border-r border-b md:border-b-0 border-line">
              <div className="flex items-center gap-2 text-[13px] font-medium text-muted">
                <Unlock className="w-4 h-4" />
                <span>Viewer</span>
              </div>
              <h3 className="text-[19px] font-semibold tracking-[-0.015em] mt-2">
                Open to anyone with the link
              </h3>
              <ul className="mt-5 space-y-2.5 text-[13px]">
                {[
                  ['Can', 'Play, pause, step forward and back'],
                  ['Can', 'Inspect live balances and invariants'],
                  ['Can', 'Record 1080p video of the run'],
                  ['Cannot', 'Move nodes or edit rules'],
                ].map(([mode, text]) => (
                  <li key={text} className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                        mode === 'Can' ? 'bg-ok' : 'bg-danger'
                      }`}
                    />
                    <span className="text-muted">
                      {text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-2 text-[13px] font-medium text-muted">
                <Shield className="w-4 h-4" />
                <span>Owner</span>
              </div>
              <h3 className="text-[19px] font-semibold tracking-[-0.015em] mt-2">
                Full control when signed in
              </h3>
              <ul className="mt-5 space-y-2.5 text-[13px]">
                {[
                  'Drag and place nodes anywhere on the canvas',
                  'Add, connect, and delete nodes and edges',
                  'Change split percentages, goals and thresholds',
                  'Fork a shared model into your own editable copy',
                ].map((text) => (
                  <li key={text} className="flex items-start gap-2.5 text-muted">
                    <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-ink shrink-0" />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
              <button onClick={() => onOpenSimulator()} className="ds-btn mt-6">
                <span>Start from a blank canvas</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="capabilities" className="py-16 sm:py-20 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-[54ch] mb-10">
            <p className="ds-eyebrow mb-2">Engine</p>
            <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight">
              Built for flows that must add up.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-line">
            {[
              {
                icon: <Video className="w-4 h-4" />,
                title: '1080p video capture',
                body: 'The engine walks the flow, draws tokens along each edge, and gives you a .webm file to share.',
              },
              {
                icon: <Shield className="w-4 h-4" />,
                title: 'Live invariants',
                body: 'Write a rule such as “total fee + net amount = total input” and watch it hold, or fail, on every step.',
              },
              {
                icon: <Share2 className="w-4 h-4" />,
                title: 'Link-based sharing',
                body: 'The whole model is packed into the URL, with an optional step bookmark. No server or account needed to view.',
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="py-6 md:px-6 md:first:pl-0 md:last:pr-0 md:border-l md:first:border-l-0 border-b border-line md:border-b-0 md:border-t-0"
              >
                <div className="text-muted mb-3">{feature.icon}</div>
                <h3 className="text-[15px] font-semibold tracking-[-0.01em]">{feature.title}</h3>
                <p className="text-[13px] text-muted mt-2 leading-relaxed max-w-[38ch]">
                  {feature.body}
                </p>
              </div>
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
              Create account
            </button>
            <button
              onClick={() => onOpenSimulator()}
              className="ds-btn ds-btn-lg bg-transparent text-white border-white/25 hover:bg-white/10 hover:border-white/40"
            >
              Open simulator
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-muted">
          <div className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-faint" />
            <span>Janut Simulator · Visual flow and system logic modeler</span>
          </div>
          {onNavigateDocs && (
            <button
              onClick={onNavigateDocs}
              className="inline-flex items-center gap-1.5 hover:text-ink transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Documentation & guide</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
