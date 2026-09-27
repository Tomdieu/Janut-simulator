import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Layers,
  Play,
  ArrowRight,
  CheckCircle2,
  Video,
  Shield,
  Share2,
  FileCode,
  RotateCcw,
  Sparkles,
  Lock,
  Unlock,
  GitFork,
  ChevronRight,
  Search,
  Copy,
  Check,
  ExternalLink,
  Database,
  Repeat,
  Cpu,
  FolderOpen,
  HelpCircle,
  Info,
  Sliders,
  Download,
  Home,
  User,
  LogIn,
  Zap,
  Terminal,
  MousePointer,
  Keyboard,
  ArrowDownRight,
  Eye,
} from 'lucide-react';
import { TEMPLATES } from '../../data/defaultTemplates';
import { useAuthStore } from '../../store/useAuthStore';

interface DocumentationPageProps {
  onNavigateHome: () => void;
  onOpenSimulator: (templateId?: string) => void;
  onOpenAuthModal: (mode?: 'signin' | 'signup') => void;
  onOpenSimulationsManager?: () => void;
}

export const DocumentationPage: React.FC<DocumentationPageProps> = ({
  onNavigateHome,
  onOpenSimulator,
  onOpenAuthModal,
  onOpenSimulationsManager,
}) => {
  const { currentUser, isAuthenticated } = useAuthStore();
  const [activeSection, setActiveSection] = useState<string>('getting-started');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSnippet(id);
    setTimeout(() => {
      setCopiedSnippet((prev) => (prev === id ? null : prev));
    }, 2500);
  };

  const sections = [
    { id: 'getting-started', title: '1. Getting Started & Philosophy' },
    { id: 'metamodel-nodes', title: '2. Metamodel & Node Types' },
    { id: 'invariants-boundaries', title: '3. State Boundaries & Invariants' },
    { id: 'complete-example', title: '4. Complete Example: Escrow Loop' },
    { id: 'workspace-guide', title: '5. Workspace Controls & Canvas' },
    { id: 'video-recording', title: '6. Full HD 1080p Video Recording' },
    { id: 'access-control', title: '7. Access Rules, Forking & Storage' },
    { id: 'sharing-export', title: '8. URL Sharing & JSON Specs' },
    { id: 'faq', title: '9. Frequently Asked Questions' },
  ];

  const filteredSections = useMemo(() => {
    if (!searchQuery.trim()) return sections;
    const q = searchQuery.toLowerCase();
    return sections.filter((s) => s.title.toLowerCase().includes(q));
  }, [searchQuery]);

  const canonicalExampleJson = JSON.stringify(TEMPLATES[0], null, 2);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-sky-500/30 selection:text-sky-200">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-slate-950/85 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onNavigateHome}
            title="Return to Janut Simulator Home"
            className="flex items-center gap-2.5 px-2 py-1 rounded-lg hover:bg-slate-900 border border-transparent hover:border-slate-800 transition-all text-left group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400 group-hover:scale-105 transition-transform">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-sm sm:text-base tracking-tight text-white group-hover:text-sky-300 transition-colors flex items-center gap-1.5">
                Janut Simulator
                <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800 font-semibold">
                  DOCS
                </span>
              </span>
            </div>
          </button>
        </div>

        {/* Global Search within Documentation */}
        <div className="hidden md:flex items-center relative w-72">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search guides, nodes, examples..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-800 text-xs text-slate-200 pl-8 pr-3 py-1.5 rounded-lg focus:outline-none focus:border-sky-500 transition-colors placeholder:text-slate-500"
          />
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={onNavigateHome}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-slate-900 rounded-lg transition-colors border border-slate-800"
          >
            <Home className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">Landing Page</span>
          </button>

          <button
            onClick={() => onOpenSimulator()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-lg shadow-sm transition-all cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Launch Simulator</span>
          </button>

          {isAuthenticated && currentUser ? (
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm ml-1"
              style={{ backgroundColor: currentUser.avatarColor }}
              title={currentUser.name}
            >
              {currentUser.name[0]}
            </div>
          ) : (
            <button
              onClick={() => onOpenAuthModal('signin')}
              className="hidden sm:flex items-center gap-1 px-3 py-1.5 text-xs text-slate-300 hover:text-white bg-slate-900 border border-slate-800 rounded-lg transition-colors"
            >
              <LogIn className="w-3.5 h-3.5 text-sky-400" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </header>

      {/* Docs Header Banner */}
      <section className="bg-gradient-to-b from-sky-950/30 to-slate-950 border-b border-slate-800/80 py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-950/80 border border-sky-800/60 text-sky-300 text-xs font-mono">
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              <span>OFFICIAL SYSTEM MANUAL & ARCHITECTURE SPECIFICATION</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Janut Simulator Documentation
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Complete guide to visual discrete-event system simulation, flowchart execution, multi-axis 2D canvas modeling, state invariants, and video rendering.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                const el = document.getElementById('complete-example');
                el?.scrollIntoView({ behavior: 'smooth' });
                setActiveSection('complete-example');
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-sky-500/40 text-sky-300 font-semibold text-xs rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-sky-400" />
              <span>Jump to Complete Example</span>
            </button>
            <button
              onClick={() => onOpenSimulator('gofundme-canonical')}
              className="flex items-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Run Live Example</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-8 py-10 flex flex-col lg:flex-row gap-8 flex-1">
        {/* Left Sticky Sidebar Navigation */}
        <aside className="lg:w-64 shrink-0">
          <div className="sticky top-24 space-y-4">
            <div className="text-xs font-mono uppercase font-bold text-slate-400 tracking-wider px-2">
              Documentation Index
            </div>
            <nav className="space-y-1">
              {filteredSections.map((sec) => (
                <button
                  key={sec.id}
                  onClick={() => {
                    setActiveSection(sec.id);
                    const el = document.getElementById(sec.id);
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-all flex items-center justify-between group cursor-pointer ${
                    activeSection === sec.id
                      ? 'bg-sky-500/10 text-sky-300 border border-sky-500/30 font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                  }`}
                >
                  <span className="truncate">{sec.title}</span>
                  <ChevronRight
                    className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                      activeSection === sec.id
                        ? 'text-sky-400 translate-x-0.5'
                        : 'text-slate-600 group-hover:text-slate-400'
                    }`}
                  />
                </button>
              ))}
            </nav>

            {/* Quick Helper Box */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs space-y-2 mt-6">
              <div className="flex items-center gap-1.5 text-sky-400 font-semibold">
                <Info className="w-3.5 h-3.5" />
                <span>Need immediate practice?</span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Launch any of the 4 canonical models directly into the canvas with pre-wired nodes and test cases.
              </p>
              <button
                onClick={() => onOpenSimulator('gofundme-canonical')}
                className="w-full mt-2 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-center rounded-lg text-[11px] font-semibold transition-colors border border-slate-700 block cursor-pointer"
              >
                Open GoFundMe Workspace
              </button>
            </div>
          </div>
        </aside>

        {/* Right Article Body */}
        <main className="flex-1 space-y-16 max-w-4xl">
          {/* Section 1: Getting Started */}
          <section id="getting-started" className="scroll-mt-24 space-y-5">
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 font-semibold uppercase">
              <span>Section 1</span>
              <span>•</span>
              <span>System Concept</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              1. Getting Started & Simulation Philosophy
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Standard diagrams are usually static pictures: an image or SVG file that sits in documentation and provides zero guarantees that the underlying logic is valid.
            </p>
            <p className="text-sm text-slate-300 leading-relaxed">
              <strong>Janut Simulator</strong> transforms diagrams into an executable mathematical model. Every flowchart, swimlane, or data-flow diagram is parsed by our discrete-event compiler into a sequence of execution steps with real-time state mutation logs, active token animations, state boundary verifications, and conservation invariants.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
                <div className="w-7 h-7 rounded-lg bg-sky-500/10 text-sky-400 flex items-center justify-center font-bold text-xs border border-sky-500/20">
                  1
                </div>
                <h4 className="text-xs font-bold text-white">Visual Modeling</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Compose nodes, wire directional edges, drag freely on multi-axes, and define parameters without constraint.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-xs border border-emerald-500/20">
                  2
                </div>
                <h4 className="text-xs font-bold text-white">Event Simulation</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Step forward, step back, adjust playback speed, and watch state properties update in the live ledger.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
                <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center font-bold text-xs border border-indigo-500/20">
                  3
                </div>
                <h4 className="text-xs font-bold text-white">Record & Share</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Export 1080p full-framerate `.webm` videos or generate state-preserving URLs for instant peer review.
                </p>
              </div>
            </div>
          </section>

          {/* Section 2: Metamodel & Node Types */}
          <section id="metamodel-nodes" className="scroll-mt-24 space-y-6 pt-4 border-t border-slate-800/80">
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 font-semibold uppercase">
              <span>Section 2</span>
              <span>•</span>
              <span>Grammar of Systems</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              2. Metamodel & Supported Node Types
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Janut implements the universal flowchart and system dynamics metamodel. Every node contains specific operational semantics:
            </p>

            <div className="space-y-4">
              {/* Node Type 1: Start / End Boundaries */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-950 border border-slate-700 flex items-center justify-center text-sky-400 shrink-0">
                  <span className="w-6 h-3 rounded-full border-2 border-sky-400" />
                </div>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-white">Start / End Boundaries (Terminators)</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800">
                      start_end
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Defines the lifecycle perimeter of a flow. Start nodes encode <strong>pre-conditions</strong> (e.g. <code>KYC Verified == true</code>) that must hold before entry. End nodes assert <strong>post-conditions</strong> (e.g. <code>Escrow Balance == $0.00</code>) that must hold upon termination.
                  </p>
                </div>
              </div>

              {/* Node Type 2: Process / Action */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-950 border border-blue-500/50 flex items-center justify-center text-blue-400 shrink-0">
                  <div className="w-6 h-4 border-2 border-blue-400 rounded-sm" />
                </div>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-white">Process / Action (Tasks)</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800">
                      process
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Standard rectangular computational or operational step. Modifies numerical value payloads (e.g. <code>$100.00</code> transfer), invokes third-party services, or computes transformations.
                  </p>
                </div>
              </div>

              {/* Node Type 3: Decision Gateway */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-950 border border-amber-500/50 flex items-center justify-center text-amber-400 shrink-0">
                  <div className="w-4 h-4 border-2 border-amber-400 rotate-45" />
                </div>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-white">Decision Gateway (Diamonds)</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                      decision
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Evaluates runtime conditions. Supports <strong>Binary (True/False)</strong> branching, <strong>Threshold</strong> gating (e.g. <code>balance &gt;= goal</code>), and <strong>Proportional Splitting</strong> (e.g. 10% platform fee vs 90% campaign fund).
                  </p>
                </div>
              </div>

              {/* Node Type 4: Data Store */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-950 border border-purple-500/50 flex items-center justify-center text-purple-400 shrink-0">
                  <Database className="w-5 h-5 text-purple-400" />
                </div>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-white">Data Store & Persistent Ledgers</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
                      data_store
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Stateful persistent storage (Database, Escrow Smart Contract, In-Memory Cache, Platform Treasury). Maintains balance, recordsCount, and status across simulation steps.
                  </p>
                </div>
              </div>

              {/* Node Type 5: Looping Controller */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-950 border border-cyan-500/50 flex items-center justify-center text-cyan-400 shrink-0">
                  <Repeat className="w-5 h-5 text-cyan-400" />
                </div>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-white">Loop & Iteration Controller</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                      loop
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Controls repetitive execution cycles with feedback paths (e.g. simulating multiple donor pledges). Emits iteration packets until maximum threshold is satisfied, then routes to exit port.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: State Boundaries & Invariants */}
          <section id="invariants-boundaries" className="scroll-mt-24 space-y-6 pt-4 border-t border-slate-800/80">
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 font-semibold uppercase">
              <span>Section 3</span>
              <span>•</span>
              <span>Formal Verification</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              3. State Boundaries & Mathematical Invariants
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              How do you know an architecture is correct? In Janut, every scene defines <strong>pre-conditions</strong>, <strong>post-conditions</strong>, and <strong>mathematical invariants</strong> that are continuously evaluated.
            </p>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                <span>Example: Escrow Fund Conservation Law</span>
              </h4>
              <div className="bg-slate-950 p-4 rounded-xl font-mono text-xs text-emerald-300 border border-slate-800 space-y-1">
                <div>// Mathematical Invariant #1: Conservation of Money</div>
                <div className="text-white font-bold">
                  Inflow($200) == Platform Treasury($20) + Bank ACH Disbursement($180)
                </div>
                <div className="text-slate-400 text-[11px] pt-1">
                  Evaluation: <span className="text-emerald-400 font-bold">PASS (Invariant satisfied across all 9 execution steps)</span>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                If an edge drops funds or an accumulator produces roundoff leakage, the invariant monitor displays a warning, pinpointing the exact step where conservation failed.
              </p>
            </div>
          </section>

          {/* Section 4: Complete Example Walkthrough */}
          <section id="complete-example" className="scroll-mt-24 space-y-6 pt-4 border-t border-slate-800/80">
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 font-semibold uppercase">
              <span>Section 4</span>
              <span>•</span>
              <span>Step-by-Step Tutorial</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  4. Complete Example: GoFundMe Escrow & Donor Loop
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Full step-by-step trace of donor pledge looping, platform split, and final bank settlement.
                </p>
              </div>

              <button
                onClick={() => onOpenSimulator('gofundme-canonical')}
                className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-xl shadow-md transition-all shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Open in Workspace</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>

            {/* Step-by-Step Trace Timeline */}
            <div className="space-y-4">
              <div className="relative pl-6 border-l-2 border-sky-500/40 space-y-6">
                {/* Step 1 */}
                <div className="relative group">
                  <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-sky-500 ring-4 ring-slate-950 flex items-center justify-center text-[10px] font-bold text-slate-950" />
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-sky-300">
                        Step 1: Start Terminator & KYC Pre-Condition Check
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">Node: start-node</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Verifies that the campaign creator identity has passed KYC compliance checks before capital solicitation can commence.
                    </p>
                    <div className="font-mono text-[11px] text-emerald-400 bg-slate-950 px-2.5 py-1 rounded border border-slate-800 inline-block">
                      Pre-Condition: KYC Verified == true [OK]
                    </div>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="relative group">
                  <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-sky-500 ring-4 ring-slate-950 flex items-center justify-center text-[10px] font-bold text-slate-950" />
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-sky-300">
                        Step 2: Input / Output Campaign Goal Registration
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">Node: io-campaign-input</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Creator specifies campaign target goal: <code>$500.00</code>. An input packet is issued through port <code>out</code>.
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="relative group">
                  <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-sky-500 ring-4 ring-slate-950 flex items-center justify-center text-[10px] font-bold text-slate-950" />
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-sky-300">
                        Step 3: Escrow Smart Account Deployment
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">Node: store-campaign-fund</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Allocates isolated ledger <code>Campaign Escrow</code> with initial balance <code>$0.00</code> and status <code>"Open for Donations"</code>.
                    </p>
                  </div>
                </div>

                {/* Step 4 */}
                <div className="relative group">
                  <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-cyan-400 ring-4 ring-slate-950 flex items-center justify-center text-[10px] font-bold text-slate-950" />
                  <div className="p-4 rounded-xl bg-slate-900 border border-cyan-800/60 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-cyan-300">
                        Step 4: Iterative Donor Loop (Iteration #1 & #2)
                      </span>
                      <span className="text-[10px] font-mono text-cyan-400">Node: loop-donations</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Loop triggers donor pledges of <code>$100.00</code> each. Every pledge routes to the Decision Split node:
                    </p>
                    <ul className="text-xs font-mono space-y-1 text-slate-300 pl-2">
                      <li>• <strong>Branch A (10%):</strong> Transferred to <code>Platform Treasury ($10.00)</code></li>
                      <li>• <strong>Branch B (90%):</strong> Transferred to <code>Campaign Escrow ($90.00)</code></li>
                      <li>• Feedback edge repeats until iteration cap (2 donors = $200 gross)</li>
                    </ul>
                  </div>
                </div>

                {/* Step 5 */}
                <div className="relative group">
                  <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-emerald-400 ring-4 ring-slate-950 flex items-center justify-center text-[10px] font-bold text-slate-950" />
                  <div className="p-4 rounded-xl bg-slate-900 border border-emerald-800/60 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-300">
                        Step 5: ACH Disbursement & Post-Condition Audit
                      </span>
                      <span className="text-[10px] font-mono text-emerald-400">Node: end-node</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Escrow fund releases accumulated <code>$180.00</code> to Owner Bank Account via ACH transfer.
                    </p>
                    <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono text-[11px] text-slate-300 space-y-1">
                      <div>Final Escrow Balance: <strong className="text-emerald-400">$0.00</strong> (Drained)</div>
                      <div>Bank ACH Received: <strong className="text-emerald-400">$180.00</strong></div>
                      <div>Platform Retained: <strong className="text-sky-400">$20.00</strong></div>
                      <div>Invariant Proof: <strong className="text-emerald-400">$20 + $180 == $200 (MATCH)</strong></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Copyable Raw Specification */}
            <div className="mt-6 p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-sky-400" />
                  <span>Canonical JSON Metamodel Representation</span>
                </span>
                <button
                  onClick={() => handleCopy(canonicalExampleJson, 'json-spec')}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition-colors border border-slate-700 cursor-pointer"
                >
                  {copiedSnippet === 'json-spec' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400 font-semibold">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy JSON</span>
                    </>
                  )}
                </button>
              </div>

              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 max-h-48 overflow-y-auto text-[11px] font-mono text-slate-400">
                <pre>{canonicalExampleJson.slice(0, 1200)}... (truncated for preview)</pre>
              </div>
            </div>
          </section>

          {/* Section 5: Workspace Guide */}
          <section id="workspace-guide" className="scroll-mt-24 space-y-6 pt-4 border-t border-slate-800/80">
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 font-semibold uppercase">
              <span>Section 5</span>
              <span>•</span>
              <span>User Interface</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              5. Workspace Controls & Multi-Axis Canvas
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              The Janut Simulator interface is divided into 4 primary functional zones designed for precision flow engineering:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <MousePointer className="w-4 h-4 text-sky-400" />
                  <span>Multi-Axis 2D Canvas (Center Stage)</span>
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Drag any node freely on the X and Y axes at 120 FPS. Directional connection lines auto-route dynamically. Click any output port (e.g. <code>out</code>, <code>loop_continue</code>) and connect it to a target input port.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-400" />
                  <span>Right Inspector & State Panel</span>
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Select any node to view and configure thresholds, titles, mathematical rules, and split percentages. Live entities table shows real-time balances for every data store in the system.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  <span>Left Palette Toolbar</span>
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Click or drag from the palette to inject new Terminators, Tasks, Decision Diamonds, Ledgers, Parallel Branches, or Iteration Controllers into your workflow.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Play className="w-4 h-4 text-amber-400" />
                  <span>Bottom Playback Control Deck</span>
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Play, Pause, Step Forward, and Step Back through the compiled discrete steps. Toggle simulation speeds (0.5x, 1x, 2x, 4x) or initiate video recording.
                </p>
              </div>
            </div>

            {/* Keyboard Shortcuts Table */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-white flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-sky-400" />
                <span>Keyboard Shortcuts Reference</span>
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-slate-400 text-[10px] uppercase">Spacebar</div>
                  <div className="font-bold text-sky-300">Play / Pause</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-slate-400 text-[10px] uppercase">Right Arrow →</div>
                  <div className="font-bold text-sky-300">Step Forward</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-slate-400 text-[10px] uppercase">Left Arrow ←</div>
                  <div className="font-bold text-sky-300">Step Backward</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-slate-400 text-[10px] uppercase">Escape (Esc)</div>
                  <div className="font-bold text-sky-300">Deselect Element</div>
                </div>
              </div>
            </div>
          </section>

          {/* Section 6: Video Recording */}
          <section id="video-recording" className="scroll-mt-24 space-y-6 pt-4 border-t border-slate-800/80">
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 font-semibold uppercase">
              <span>Section 6</span>
              <span>•</span>
              <span>Full HD Capture</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              6. Full HD 1080p Canvas Video Recording
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Anyone with access—including unauthenticated public viewers—can generate high-definition video walkthroughs of any simulation directly inside their browser:
            </p>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Automated Capture Engine</h4>
                  <p className="text-xs text-slate-400">Zero external dependencies or server screen-capture needed</p>
                </div>
              </div>

              <ol className="text-xs text-slate-300 space-y-2.5 pl-4 list-decimal leading-relaxed">
                <li>
                  Click the <strong>Record</strong> button in either the top workspace header or the bottom playback deck.
                </li>
                <li>
                  The engine resets to Step 0 and renders all frames smoothly onto an offscreen canvas at 1920x1080 resolution.
                </li>
                <li>
                  During capture, active edges glow, tokens glide along bezier trajectories, and entity state tables update on the HUD.
                </li>
                <li>
                  Upon simulation completion, the video encoder compiles a standard <code>.webm</code> file with instant preview and download options.
                </li>
              </ol>
            </div>
          </section>

          {/* Section 7: Access Control & Forking */}
          <section id="access-control" className="scroll-mt-24 space-y-6 pt-4 border-t border-slate-800/80">
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 font-semibold uppercase">
              <span>Section 7</span>
              <span>•</span>
              <span>Security & Roles</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              7. Access Rules, Forking & Storage Persistence
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Janut Simulator implements non-destructive read-only public sharing alongside verified author ownership:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-400" />
                  <h4 className="text-sm font-bold text-white">Public Viewer Mode</h4>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Active when viewing someone else's simulation or canonical template.
                </p>
                <ul className="text-xs text-slate-300 font-mono space-y-1.5 pl-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Run simulation, pause, step through</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Inspect live entity balances & invariants</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Record 1080p canvas video</span>
                  </li>
                  <li className="flex items-center gap-2 text-rose-300">
                    <Lock className="w-3.5 h-3.5 text-rose-400" />
                    <span>Node dragging & palette locked</span>
                  </li>
                </ul>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900/80 border border-sky-800/50 space-y-3">
                <div className="flex items-center gap-2">
                  <Unlock className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-sm font-bold text-white">Author / Owner Mode</h4>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Active when signed in to your account for models you created or forked.
                </p>
                <ul className="text-xs text-slate-300 font-mono space-y-1.5 pl-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Full multi-axis 2D drag freedom</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Add, rewire, and delete nodes & edges</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Modify thresholds, rules & splits</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Delete simulation with confirmation</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <h5 className="text-xs font-bold text-white flex items-center gap-2">
                  <GitFork className="w-3.5 h-3.5 text-indigo-400" />
                  <span>The 1-Click "Fork to Modify" Pattern</span>
                </h5>
                <p className="text-[11px] text-slate-400">
                  When a viewer wants to customize a read-only model, clicking "Fork to Edit" clones the model into their personal library in 1 click.
                </p>
              </div>
              <button
                onClick={() => onOpenSimulator('gofundme-canonical')}
                className="px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500 text-indigo-300 hover:text-slate-950 font-semibold text-xs rounded-lg transition-colors border border-indigo-500/40 shrink-0 cursor-pointer"
              >
                Try Forking
              </button>
            </div>
          </section>

          {/* Section 8: Sharing & Export */}
          <section id="sharing-export" className="scroll-mt-24 space-y-6 pt-4 border-t border-slate-800/80">
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 font-semibold uppercase">
              <span>Section 8</span>
              <span>•</span>
              <span>Collaboration</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              8. Zero-Config URL Sharing & JSON Export
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Share any simulation model instantly without setting up databases or cloud storage accounts:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-sky-400" />
                  <span>URL-Safe LZ Compression</span>
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Click the <strong>Share</strong> button in the workspace header to generate a compressed link encoding the entire node topology and optional step bookmark (e.g. <code>#flow=...&step=4</code>).
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-emerald-400" />
                  <span>JSON File Import & Export</span>
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Click <strong>JSON</strong> in the header to download the full scene schema as a formatted <code>.json</code> file or paste an external configuration to instantly render it.
                </p>
              </div>
            </div>
          </section>

          {/* Section 9: FAQ */}
          <section id="faq" className="scroll-mt-24 space-y-6 pt-4 border-t border-slate-800/80">
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 font-semibold uppercase">
              <span>Section 9</span>
              <span>•</span>
              <span>Questions & Answers</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              9. Frequently Asked Questions
            </h2>

            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <h4 className="text-xs font-bold text-white">Do I need to sign up to view and run simulations?</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  No. Anyone can open simulation examples or shared links, step through the entire model, view live ledger mutations, and record 1080p video without creating an account.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <h4 className="text-xs font-bold text-white">Where are my saved simulations stored?</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  All created and forked simulations are securely stored in your browser's persistent <code>localStorage</code> under <code>janut_user_simulations</code>, managed reactively with Zustand.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <h4 className="text-xs font-bold text-white">How do I delete a simulation I no longer need?</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Go to <strong>My Simulations</strong> in the header or landing page, click the red trash icon on your simulation, and confirm the deletion. You can only delete simulations that you own.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <h4 className="text-xs font-bold text-white">Does node dragging reset my simulation playback?</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  No! Janut separates visual layout coordinates from logical graph topology. You can move nodes on all axes at 120 FPS without interrupting or resetting active step execution.
                </p>
              </div>
            </div>
          </section>

          {/* Bottom Action Footer in Docs */}
          <div className="pt-10 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <button
              onClick={onNavigateHome}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-sky-400" />
              <span>Return to Janut Landing Page</span>
            </button>

            <button
              onClick={() => onOpenSimulator()}
              className="flex items-center gap-2 px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-sky-500/20 transition-all cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Launch Workspace Now</span>
            </button>
          </div>
        </main>
      </div>
    </div>
  );
};
