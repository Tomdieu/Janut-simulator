import React, { useState } from 'react';
import {
  Play,
  Share2,
  Video,
  Shield,
  Layers,
  ArrowRight,
  GitBranch,
  Database,
  Repeat,
  Sparkles,
  Lock,
  Unlock,
  CheckCircle2,
  Cpu,
  Zap,
  User,
  LogIn,
  UserPlus,
  ExternalLink,
  ChevronRight,
  Flame,
  LayoutGrid,
  Trash2,
  Copy,
  Plus,
  FolderOpen,
  AlertTriangle,
  X,
  BookOpen,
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

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenSimulator,
  onOpenAuthModal,
  onOpenSimulationsManager,
  onNavigateDocs,
}) => {
  const { currentUser, isAuthenticated, logout } = useAuthStore();
  const {
    simulations,
    getUserSimulations,
    deleteSimulation,
    duplicateSimulation,
    createBlankSimulation,
  } = useSimulationsStore();

  const userSimulations = currentUser ? getUserSimulations(currentUser.id) : [];

  const [showcaseTab, setShowcaseTab] = useState<'examples' | 'my_simulations'>('examples');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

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
    const cloned = duplicateSimulation(sim, currentUser);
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-sky-500/30 selection:text-sky-200 relative">
      {/* Toast Notification Banner */}
      {toastNotice && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-2 bg-emerald-950/95 border border-emerald-600/70 rounded-full shadow-2xl backdrop-blur-md text-xs text-emerald-200 animate-in fade-in slide-in-from-top-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastNotice}</span>
          <button
            onClick={() => setToastNotice(null)}
            className="ml-2 p-0.5 rounded-full hover:bg-emerald-800 text-emerald-300 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Layers className="w-4 h-4" />
          </div>
          <span className="font-bold text-base tracking-tight text-white flex items-center gap-2">
            Janut Simulator
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800">
              v4.0
            </span>
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
          <a href="#examples" className="hover:text-white transition-colors">
            Simulation Examples
          </a>
          {onNavigateDocs && (
            <button
              onClick={onNavigateDocs}
              className="flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              <span>Documentation</span>
            </button>
          )}
          {isAuthenticated && (
            <button
              onClick={() => {
                setShowcaseTab('my_simulations');
                const el = document.getElementById('examples');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex items-center gap-1.5 text-sky-400 hover:text-sky-300 transition-colors cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>My Simulations ({userSimulations.length})</span>
            </button>
          )}
          <a href="#architectures" className="hover:text-white transition-colors">
            Architectures
          </a>
          <a href="#capabilities" className="hover:text-white transition-colors">
            Capabilities
          </a>
          <a href="#access-rules" className="hover:text-white transition-colors">
            Access & Ownership
          </a>
        </nav>

        <div className="flex items-center gap-3">
          {isAuthenticated && currentUser ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm"
                  style={{ backgroundColor: currentUser.avatarColor }}
                >
                  {currentUser.name[0]}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-medium text-white">{currentUser.name}</div>
                  <div className="text-[10px] text-slate-400">{currentUser.role}</div>
                </div>
              </div>

              <button
                onClick={() => onOpenSimulator()}
                className="flex items-center gap-1.5 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs rounded-lg shadow-lg shadow-sky-500/25 transition-all cursor-pointer"
              >
                <span>Open Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={logout}
                className="text-xs text-slate-400 hover:text-slate-200 px-2 py-1 rounded transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenAuthModal('signin')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-900 border border-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-sky-400" />
                <span>Sign In</span>
              </button>

              <button
                onClick={() => onOpenAuthModal('signup')}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create Account</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 px-6 max-w-6xl mx-auto text-center overflow-hidden">
        {/* Decorative Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-sky-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-sky-300 text-xs font-mono mb-6 shadow-inner">
          <Sparkles className="w-3.5 h-3.5 text-sky-400" />
          <span>VISUAL DISCRETE-EVENT SIMULATION & SYSTEM LOGIC ENGINE</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight">
          Model, Trace, and Record{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-indigo-300 to-emerald-400">
            What Actually Happens
          </span>{' '}
          Inside Any System.
        </h1>

        <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Automated tests only tell you pass or fail. <strong>Janut Simulator</strong> lets you compose actors, decision gateways, loops, and data stores—then step through live token flows, verify mathematical invariants, and record 1080p video walkthroughs.
        </p>

        {/* Hero Actions */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => onOpenSimulator()}
            className="flex items-center gap-2 px-6 py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm rounded-xl shadow-xl shadow-sky-500/25 transition-all transform hover:-translate-y-0.5"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Launch Simulator</span>
          </button>

          {isAuthenticated && (
            <button
              onClick={() => {
                setShowcaseTab('my_simulations');
                const el = document.getElementById('examples');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex items-center gap-2 px-6 py-3 bg-slate-900 hover:bg-slate-800 border border-sky-500/40 text-sky-300 hover:text-white font-semibold text-sm rounded-xl transition-all cursor-pointer"
            >
              <FolderOpen className="w-4 h-4 text-sky-400" />
              <span>My Simulations ({userSimulations.length})</span>
            </button>
          )}

          <a
            href="#examples"
            onClick={() => setShowcaseTab('examples')}
            className="flex items-center gap-2 px-6 py-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 font-semibold text-sm rounded-xl transition-all"
          >
            <span>Explore Live Examples</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </a>
        </div>

        {/* Feature Pills */}
        <div className="mt-12 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400 font-mono">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Public Read-Only Viewing</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Owner-Protected Modification</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>1080p Canvas Video Recording</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Multi-Axis 2D Drag Freedom</span>
          </div>
        </div>
      </section>

      {/* Examples & My Simulations Showcase Section */}
      <section id="examples" className="py-16 px-6 max-w-6xl mx-auto w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-sky-400 font-bold mb-1">
              Interactive Library
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              {showcaseTab === 'my_simulations' ? 'My Saved Simulations' : 'Explore Ready-to-Run Simulations'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              {showcaseTab === 'my_simulations'
                ? 'Manage your personal simulation flows, open any instance to edit, duplicate, or delete unneeded models.'
                : 'Anyone can view, step through, and record these instances. To modify and customize, sign in as the owner or 1-click Fork the simulation.'}
            </p>
          </div>

          {/* Tab Switcher & Create Button */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center p-1 bg-slate-900 border border-slate-800 rounded-xl">
              <button
                onClick={() => setShowcaseTab('examples')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  showcaseTab === 'examples'
                    ? 'bg-sky-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Canonical Examples ({TEMPLATES.length})
              </button>
              <button
                onClick={() => {
                  if (!isAuthenticated) {
                    onOpenAuthModal('signin');
                  } else {
                    setShowcaseTab('my_simulations');
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  showcaseTab === 'my_simulations'
                    ? 'bg-sky-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>My Simulations</span>
                {isAuthenticated && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-800 text-sky-300 font-bold">
                    {userSimulations.length}
                  </span>
                )}
              </button>
            </div>

            {isAuthenticated && (
              <button
                onClick={handleCreateNew}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-300 hover:text-white font-semibold text-xs rounded-xl border border-slate-700 transition-colors shadow-sm cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Simulation</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab 1: Canonical Examples Grid */}
        {showcaseTab === 'examples' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all shadow-xl flex flex-col justify-between group"
              >
                <div>
                  {/* Header Badge & Owner */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800/60 font-semibold">
                      {tpl.flowchartType} Flowchart
                    </span>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                      <User className="w-3 h-3 text-slate-500" />
                      <span>Owner: <strong className="text-slate-300">{tpl.ownerName || 'Ivan Tomdieu'}</strong></span>
                    </div>
                  </div>

                  {/* Title & Subtitle */}
                  <h3 className="text-base font-bold text-white group-hover:text-sky-300 transition-colors">
                    {tpl.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    {tpl.description}
                  </p>

                  {/* Flow Specs / Metrics */}
                  <div className="mt-4 grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] font-mono text-slate-300">
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Elements</div>
                      <div className="font-semibold text-slate-200">{tpl.nodes.length} Nodes</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Routing</div>
                      <div className="font-semibold text-slate-200">{tpl.edges.length} Edges</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Access</div>
                      <div className="font-semibold text-emerald-400 flex items-center gap-1">
                        <Unlock className="w-3 h-3" /> Public View
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-mono">
                    {tpl.invariants?.length ? `${tpl.invariants.length} Math Invariants` : 'Full Simulation'}
                  </span>

                  <button
                    onClick={() => handleLaunchExample(tpl.id)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-sky-500/10 hover:bg-sky-500 text-sky-300 hover:text-slate-950 font-semibold text-xs rounded-lg border border-sky-500/30 hover:border-sky-500 transition-all shadow-sm cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Open Simulation</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: User Saved Simulations Grid with Delete Action */}
        {showcaseTab === 'my_simulations' && (
          <div>
            {!isAuthenticated ? (
              <div className="text-center py-16 px-4 rounded-2xl bg-slate-900/40 border border-dashed border-slate-800">
                <Lock className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <h3 className="text-base font-bold text-white mb-2">Sign In to View Your Simulations</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto mb-6">
                  Sign in or create an account to view, edit, duplicate, and delete your saved simulation models stored in localStorage.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => onOpenAuthModal('signin')}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-lg transition-colors border border-slate-700 cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => onOpenAuthModal('signup')}
                    className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                  >
                    Create Account Free
                  </button>
                </div>
              </div>
            ) : userSimulations.length === 0 ? (
              <div className="text-center py-16 px-4 rounded-2xl bg-slate-900/40 border border-dashed border-slate-800">
                <FolderOpen className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <h3 className="text-base font-bold text-white mb-2">No Saved Simulations Yet</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto mb-6">
                  You haven't saved any custom simulations yet. You can create a blank workflow from scratch, or fork one of our canonical examples.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={handleCreateNew}
                    className="flex items-center gap-1.5 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Blank Simulation</span>
                  </button>
                  <button
                    onClick={() => setShowcaseTab('examples')}
                    className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-lg transition-colors border border-slate-700 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-sky-400" />
                    <span>Browse Examples to Fork</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {userSimulations.map((sim) => {
                  const isDeletingThis = deletingId === sim.id;

                  return (
                    <div
                      key={sim.id}
                      className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all shadow-xl flex flex-col justify-between group relative overflow-hidden"
                    >
                      <div>
                        {/* Header Badge & Owner */}
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800/60 font-semibold">
                            {sim.flowchartType} Flowchart
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/70 text-emerald-300 flex items-center gap-1">
                            <Unlock className="w-2.5 h-2.5" />
                            <span>Your Simulation</span>
                          </span>
                        </div>

                        {/* Title & Subtitle */}
                        <h3 className="text-base font-bold text-white group-hover:text-sky-300 transition-colors">
                          {sim.title}
                        </h3>
                        {sim.subtitle && (
                          <p className="text-xs font-medium text-slate-300 mt-1">
                            {sim.subtitle}
                          </p>
                        )}
                        {sim.description && (
                          <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                            {sim.description}
                          </p>
                        )}

                        {/* Flow Specs / Metrics */}
                        <div className="mt-4 grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] font-mono text-slate-300">
                          <div>
                            <div className="text-[10px] text-slate-500 uppercase">Elements</div>
                            <div className="font-semibold text-slate-200">{sim.nodes?.length || 0} Nodes</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-500 uppercase">Routing</div>
                            <div className="font-semibold text-slate-200">{sim.edges?.length || 0} Edges</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-slate-500 uppercase">Status</div>
                            <div className="font-semibold text-emerald-400 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Full Edit
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleDuplicate(sim)}
                            title="Duplicate simulation"
                            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => setDeletingId(isDeletingThis ? null : sim.id)}
                            title="Delete simulation"
                            className={`p-2 rounded-lg transition-colors cursor-pointer ${
                              isDeletingThis
                                ? 'bg-rose-950 text-rose-300 border border-rose-800'
                                : 'text-slate-400 hover:text-rose-400 hover:bg-rose-950/40'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          onClick={() => onOpenSimulator(sim.id)}
                          className="flex items-center gap-1.5 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-lg transition-all shadow-sm cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Open Simulation</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Inline Delete Confirmation Dialog */}
                      {isDeletingThis && (
                        <div className="mt-4 p-3 bg-rose-950/90 border border-rose-800/80 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in">
                          <div className="flex items-center gap-2 text-rose-200 text-xs">
                            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                            <span>
                              Permanently delete <strong>"{sim.title}"</strong>?
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => setDeletingId(null)}
                              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-medium transition-colors cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleDeleteSimulation(sim)}
                              className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-500 text-xs text-white font-bold transition-colors shadow-sm cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Access Rules & Ownership Specification Section */}
      <section id="access-rules" className="py-14 px-6 bg-slate-900/40 border-y border-slate-800">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <div className="text-xs font-mono uppercase tracking-wider text-sky-400 font-bold mb-1">
              Authorization & Sharing Architecture
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Public Viewer vs. Owner Editing Rules
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-xl mx-auto">
              Simulations in Janut are instantly accessible by link or from the showcase. State changes are strictly guarded to maintain author integrity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Rule 1: Public Viewers */}
            <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
                <Unlock className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Public Viewers (Anyone with Access)</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Any visitor can immediately run, step through, inspect invariants, and record Full HD videos of any simulation.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-300 font-mono pt-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Full playback: Step Forward, Back, Play, Pause</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Live balance & token visualization</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>1080p Canvas Video Recording</span>
                </li>
                <li className="flex items-center gap-2 text-rose-300">
                  <Lock className="w-4 h-4 text-rose-400" />
                  <span>Modifications locked (Non-destructive)</span>
                </li>
              </ul>
            </div>

            {/* Rule 2: Verified Owners */}
            <div className="p-6 rounded-2xl bg-slate-950 border border-sky-800/40 space-y-3 shadow-lg shadow-sky-500/5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Verified Simulation Owners</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                When you sign in and create or fork a simulation, you gain full author permissions stored in your localStorage account.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-300 font-mono pt-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Drag & reposition nodes freely on all axes</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Add, delete, and rewire nodes from palette</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Edit split percentages, goals & thresholds</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>1-Click Fork any template to own a copy</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities Section */}
      <section id="capabilities" className="py-16 px-6 max-w-6xl mx-auto w-full">
        <div className="text-center mb-12">
          <div className="text-xs font-mono uppercase tracking-wider text-sky-400 font-bold mb-1">
            Engine Features
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Built for Serious Flow Modeling
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-950 text-sky-400 flex items-center justify-center border border-sky-800">
              <Video className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-white">1080p Video Recording</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Capture Full HD canvas animations. The engine walks the flow, animates tokens, renders HUD overlays, and prompts you to save as `.webm`.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-950 text-emerald-400 flex items-center justify-center border border-emerald-800">
              <Shield className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-white">Mathematical Invariants</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Verify system integrity in real time. Prove that Conservation of Money holds, escrow accounts zero out, and balances balance.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-950 text-indigo-400 flex items-center justify-center border border-indigo-800">
              <Share2 className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-white">Zero-Config URL Sharing</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Encode full simulation models into URL-safe links with optional step bookmarks. Anyone with the link can instantly play the model.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Bottom Banner */}
      <section className="py-16 px-6 bg-gradient-to-b from-slate-950 to-sky-950/40 border-t border-slate-800 text-center">
        <div className="max-w-3xl mx-auto space-y-5">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
            Ready to Build Your Flow Simulation?
          </h2>
          <p className="text-sm text-slate-300 max-w-xl mx-auto">
            Create an account in 5 seconds to unlock your personal workspace, or jump directly into any of our live examples.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onOpenAuthModal('signup')}
              className="px-6 py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm rounded-xl shadow-xl shadow-sky-500/25 transition-all"
            >
              Create Account Free
            </button>
            <button
              onClick={() => onOpenSimulator()}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-semibold text-sm rounded-xl transition-all"
            >
              Open Simulator
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-slate-800 text-center text-xs text-slate-500 font-mono space-y-2">
        <p>Janut Simulator — Visual Flow & System Logic Modeler · All rights reserved</p>
        {onNavigateDocs && (
          <p>
            <button
              onClick={onNavigateDocs}
              className="text-sky-400 hover:text-sky-300 underline underline-offset-4 cursor-pointer"
            >
              View Full Documentation & Interactive Examples Guide
            </button>
          </p>
        )}
      </footer>
    </div>
  );
};
