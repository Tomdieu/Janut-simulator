import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Copy, FolderOpen, Lock, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';
import { useAuthStore } from '../../store/useAuthStore';
import { useSimulationsStore } from '../../store/useSimulationsStore';
import posthog, { isPostHogConfigured } from '../../lib/posthog';
import type { Scene } from '../../types/flow';

interface DashboardPageProps {
  onOpenAuthModal: (mode?: 'signin' | 'signup') => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onOpenAuthModal }) => {
  const { currentUser, isAuthenticated } = useAuthStore();
  const {
    getUserSimulations,
    loading,
    error,
    createBlankSimulation,
    duplicateSimulation,
    deleteSimulation,
    renameSimulation,
  } = useSimulationsStore();
  const navigate = useNavigate();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSubtitle, setDraftSubtitle] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const simulations = currentUser ? getUserSimulations(currentUser.id) : [];

  const loadError =
    error && error.toLowerCase().includes('no suitable key')
      ? 'Supabase did not accept the Clerk sign-in token. Check the Clerk Supabase integration and the Clerk provider in Supabase, then sign out and sign in again.'
      : error;

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 3500);
  };

  const handleNewSimulation = () => {
    if (!currentUser) {
      onOpenAuthModal('signup');
      return;
    }
    if (isPostHogConfigured) posthog.capture('new_simulation_started', { source: 'dashboard' });
    const blank = createBlankSimulation(currentUser, 'My New Flowchart Simulation', 'process');
    navigate(`/simulator/${encodeURIComponent(blank.id)}`);
  };

  const handleOpen = (id: string) => {
    if (isPostHogConfigured) posthog.capture('simulation_opened', { scene_id: id, source: 'dashboard' });
    navigate(`/simulator/${encodeURIComponent(id)}`);
  };

  const handleDuplicate = (sim: Scene) => {
    if (!currentUser) return;
    if (isPostHogConfigured) posthog.capture('simulation_duplicated', { scene_id: sim.id, source: 'dashboard' });
    duplicateSimulation(sim, currentUser);
    showNotice(`Duplicated "${sim.title}" to your dashboard.`);
  };

  const handleStartRename = (sim: Scene) => {
    setDeletingId(null);
    setEditingId(sim.id);
    setDraftTitle(sim.title);
    setDraftSubtitle(sim.subtitle || '');
  };

  const handleRename = (sim: Scene) => {
    const title = draftTitle.trim();
    if (!title) {
      showNotice('Enter a title before you save.');
      return;
    }
    renameSimulation(sim.id, title, draftSubtitle.trim());
    setEditingId(null);
    showNotice(`Renamed to "${title}".`);
  };

  const handleDelete = (sim: Scene) => {
    if (!currentUser) return;
    if (isPostHogConfigured) posthog.capture('simulation_delete_requested', { scene_id: sim.id, source: 'dashboard' });
    const result = deleteSimulation(sim.id, currentUser.id);
    if (result.success) {
      setDeletingId(null);
      showNotice(`Deleted "${sim.title}".`);
    } else {
      showNotice(result.error || 'Could not delete this simulation.');
    }
  };

  return (
    <div className="min-h-screen bg-panel text-ink flex flex-col font-sans relative">
      <SiteHeader active="dashboard" onOpenAuthModal={onOpenAuthModal} />

      {notice && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 h-9 pl-3 pr-2 bg-ink text-white rounded-md shadow-lg text-[13px] max-w-[calc(100vw-32px)]">
          <span className="truncate">{notice}</span>
          <button
            onClick={() => setNotice(null)}
            className="p-1 rounded hover:bg-white/10 text-white/70 hover:text-white transition-colors"
            aria-label="Dismiss"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
        {!isAuthenticated || !currentUser ? (
          <div className="ds-card border-dashed py-20 px-6 text-center max-w-xl mx-auto">
            <Lock className="w-6 h-6 text-faint mx-auto mb-4" />
            <h1 className="text-[20px] font-semibold tracking-[-0.02em]">
              Sign in to open your dashboard
            </h1>
            <p className="text-[13.5px] text-muted max-w-[44ch] mx-auto mt-2 leading-relaxed">
              Your dashboard shows every simulation saved to your account. Open, duplicate, or
              delete them from here.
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
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="ds-eyebrow mb-2">Dashboard</p>
                <h1 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight">
                  Your simulations
                </h1>
                <p className="text-[14px] text-muted mt-2 max-w-[56ch] leading-relaxed">
                  Saved to {currentUser.email || 'your account'}. Open a model to edit it, or
                  start a new one from a blank canvas.
                </p>
              </div>
              <button onClick={handleNewSimulation} className="ds-btn ds-btn-primary self-start sm:self-auto">
                <Plus className="w-4 h-4" />
                <span>New simulation</span>
              </button>
            </div>

            <section className="ds-card p-5 mb-8" aria-labelledby="mcp-access-title">
              <div className="flex items-start gap-3">
                <Lock className="w-4 h-4 text-muted mt-1 shrink-0" />
                <div className="min-w-0 flex-1">
                  <h2 id="mcp-access-title" className="text-[16px] font-semibold">MCP access</h2>
                  <p className="text-[13px] text-muted mt-1">
                    Add this endpoint to an MCP client that supports OAuth. The client will open
                    Clerk sign-in and request access to your saved flows; you do not need to create
                    or copy an access token.
                  </p>
                  <p className="text-[11px] text-muted mt-4">
                    MCP endpoint: <code>https://janut-simulator.vercel.app/api/mcp</code>
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/mcp')}
                    className="mt-3 text-[12px] font-medium text-accent hover:underline"
                  >
                    Read the full MCP setup guide
                  </button>
                </div>
              </div>
            </section>

            {loadError && (
              <div className="mb-6 p-3 rounded-md bg-danger-soft border border-[#f2c2be] text-danger text-[12px]">
                Cannot load your simulations: {loadError}
              </div>
            )}

            {loading ? (
              <div className="ds-card border-dashed py-16 px-6 text-center text-[13.5px] text-muted">
                Loading your simulations…
              </div>
            ) : simulations.length === 0 ? (
              <div className="ds-card border-dashed py-16 px-6 text-center">
                <FolderOpen className="w-6 h-6 text-faint mx-auto mb-4" />
                <h2 className="text-[17px] font-semibold">No saved simulations yet</h2>
                <p className="text-[13px] text-muted max-w-[46ch] mx-auto mt-1.5 leading-relaxed">
                  Start with a blank canvas, or open an example and fork it to own a copy.
                </p>
                <div className="flex items-center justify-center gap-2 mt-6">
                  <button onClick={handleNewSimulation} className="ds-btn ds-btn-primary">
                    <Plus className="w-3.5 h-3.5" />
                    <span>New simulation</span>
                  </button>
                  <button onClick={() => navigate('/')} className="ds-btn">
                    Browse examples
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {simulations.map((sim) => {
                  const isDeleting = deletingId === sim.id;
                  const isEditing = editingId === sim.id;
                  return (
                    <article key={sim.id} className="ds-card p-5 flex flex-col">
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span className="ds-badge">{sim.flowchartType} flowchart</span>
                        {sim.isPublicShare && sim.shareSlug && (
                          <span className="ds-badge ds-badge-ok">Public link</span>
                        )}
                      </div>

                      {isEditing ? (
                        <form
                          onSubmit={(event) => {
                            event.preventDefault();
                            handleRename(sim);
                          }}
                          className="flex flex-col gap-2"
                        >
                          <input
                            className="ds-input"
                            value={draftTitle}
                            onChange={(event) => setDraftTitle(event.target.value)}
                            placeholder="Simulation title"
                            aria-label="Simulation title"
                            maxLength={120}
                            autoFocus
                          />
                          <input
                            className="ds-input"
                            value={draftSubtitle}
                            onChange={(event) => setDraftSubtitle(event.target.value)}
                            placeholder="Short subtitle (optional)"
                            aria-label="Simulation subtitle"
                            maxLength={160}
                          />
                          <div className="flex items-center gap-1.5">
                            <button type="submit" className="ds-btn ds-btn-sm ds-btn-primary">
                              <Check className="w-3.5 h-3.5" />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="ds-btn ds-btn-sm"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-ink">
                            {sim.title}
                          </h2>
                          {sim.subtitle && (
                            <p className="text-[13px] font-medium text-ink/80 mt-1">{sim.subtitle}</p>
                          )}
                        </>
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
                          <dd className="text-[13px] font-medium mt-0.5">Full edit</dd>
                        </div>
                      </dl>

                      {isDeleting ? (
                        <div className="mt-5 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                          <span className="text-muted">
                            Delete <strong className="font-medium text-ink">“{sim.title}”</strong>?
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => setDeletingId(null)} className="ds-btn ds-btn-sm">
                              Cancel
                            </button>
                            <button
                              onClick={() => handleDelete(sim)}
                              className="ds-btn ds-btn-sm ds-btn-primary bg-danger border-transparent hover:bg-danger/90"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-5 pt-4 border-t border-line flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleStartRename(sim)}
                              title="Rename simulation"
                              className="ds-icon-btn"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDuplicate(sim)}
                              title="Duplicate simulation"
                              className="ds-icon-btn"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingId(sim.id)}
                              title="Delete simulation"
                              className="ds-icon-btn hover:text-danger"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button onClick={() => handleOpen(sim.id)} className="ds-btn ds-btn-sm">
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Open simulation</span>
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
};
