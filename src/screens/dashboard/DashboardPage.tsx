'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Copy, FolderOpen, Lock, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';
import { useAuthStore } from '../../store/useAuthStore';
import { useSimulationsStore } from '../../store/useSimulationsStore';
import posthog, { isPostHogConfigured } from '../../lib/posthog';
import { apiFetch } from '../../lib/apiClient';
import type { Scene } from '../../types/flow';

interface DashboardPageProps {
  onOpenAuthModal: (mode?: 'signin' | 'signup') => void;
}

interface McpTokenRecord {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

interface OAuthConnectionRecord {
  id: string;
  clientName: string;
  scope: string;
  createdAt: string;
  lastUsedAt: string | null;
}

function formatTokenDate(value: string | null): string {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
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
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSubtitle, setDraftSubtitle] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [mcpTokens, setMcpTokens] = useState<McpTokenRecord[]>([]);
  const [tokenName, setTokenName] = useState('');
  const [newToken, setNewToken] = useState<string | null>(null);
  const [tokenBusy, setTokenBusy] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [tokenCopied, setTokenCopied] = useState(false);
  const [connections, setConnections] = useState<OAuthConnectionRecord[]>([]);

  const simulations = currentUser ? getUserSimulations(currentUser.id) : [];

  const loadTokens = useCallback(async () => {
    try {
      const result = await apiFetch<{ tokens: McpTokenRecord[] }>('/api/mcp/tokens');
      setMcpTokens(result.tokens || []);
    } catch (err) {
      setTokenError(err instanceof Error ? err.message : 'Could not load MCP tokens.');
    }
    try {
      const result = await apiFetch<{ connections: OAuthConnectionRecord[] }>('/api/oauth/connections');
      setConnections(result.connections || []);
    } catch {
      // OAuth connections are optional. Keep the token list usable if this fails.
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && currentUser) void loadTokens();
  }, [isAuthenticated, currentUser, loadTokens]);

  const handleCreateToken = async () => {
    const name = tokenName.trim();
    if (!name) {
      setTokenError('Enter a token name.');
      return;
    }
    setTokenBusy(true);
    setTokenError(null);
    setNewToken(null);
    setTokenCopied(false);
    try {
      const result = await apiFetch<{ token: string; record: McpTokenRecord }>('/api/mcp/tokens', {
        method: 'POST',
        body: JSON.stringify({ name }),
      });
      setNewToken(result.token);
      setMcpTokens((prev) => [result.record, ...prev]);
      setTokenName('');
    } catch (err) {
      setTokenError(err instanceof Error ? err.message : 'Could not create MCP token.');
    } finally {
      setTokenBusy(false);
    }
  };

  const handleRevokeToken = async (id: string) => {
    setTokenError(null);
    try {
      await apiFetch('/api/mcp/tokens/' + encodeURIComponent(id), { method: 'DELETE' });
      setMcpTokens((prev) =>
        prev.map((token) => (token.id === id ? { ...token, revokedAt: new Date().toISOString() } : token))
      );
    } catch (err) {
      setTokenError(err instanceof Error ? err.message : 'Could not revoke MCP token.');
    }
  };

  const handleRevokeConnection = async (id: string) => {
    setTokenError(null);
    try {
      await apiFetch('/api/oauth/connections/' + encodeURIComponent(id), { method: 'DELETE' });
      setConnections((prev) => prev.filter((connection) => connection.id !== id));
    } catch (err) {
      setTokenError(err instanceof Error ? err.message : 'Could not revoke the connection.');
    }
  };

  const handleCopyToken = async () => {
    if (!newToken) return;
    try {
      await navigator.clipboard.writeText(newToken);
      setTokenCopied(true);
      setTimeout(() => setTokenCopied(false), 1800);
    } catch {
      setTokenCopied(false);
    }
  };

  const activeTokens = mcpTokens.filter((token) => !token.revokedAt);

  const loadError = error;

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
    router.push(`/simulator/${encodeURIComponent(blank.id)}`);
  };

  const handleOpen = (id: string) => {
    if (isPostHogConfigured) posthog.capture('simulation_opened', { scene_id: id, source: 'dashboard' });
    router.push(`/simulator/${encodeURIComponent(id)}`);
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
                    When you add the MCP endpoint in ChatGPT, Claude, or another app that supports
                    OAuth, the app opens a Janut sign-in page and asks you to allow access here.
                    Other clients use a bearer token as an
                    <code> Authorization: Bearer</code> header. Access works only with your saved
                    flows. Remove it at any time.
                  </p>
                  <p className="text-[11px] text-muted mt-4">
                    MCP endpoint: <code>https://janut.vercel.app/api/mcp</code>
                  </p>

                  <div className="mt-4 flex flex-col sm:flex-row gap-2 max-w-xl">
                    <input
                      className="ds-input flex-1"
                      placeholder="Token name, for example Cursor"
                      aria-label="MCP token name"
                      maxLength={80}
                      value={tokenName}
                      onChange={(event) => setTokenName(event.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => void handleCreateToken()}
                      disabled={tokenBusy}
                      className="ds-btn ds-btn-primary disabled:opacity-60"
                    >
                      {tokenBusy ? 'Creating…' : 'Create MCP token'}
                    </button>
                  </div>

                  {tokenError && (
                    <p className="mt-2 text-[12px] text-danger" role="alert">{tokenError}</p>
                  )}

                  {newToken && (
                    <div className="mt-3 rounded-md border border-line bg-subtle p-3 max-w-xl">
                      <p className="text-[11.5px] font-medium text-ink">
                        Copy this token now. You cannot see it again.
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <code className="min-w-0 flex-1 break-all text-[11px] text-ink">{newToken}</code>
                        <button
                          type="button"
                          onClick={() => void handleCopyToken()}
                          className="ds-btn ds-btn-sm shrink-0"
                        >
                          {tokenCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{tokenCopied ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {connections.length > 0 && (
                    <div className="mt-5 max-w-xl">
                      <h3 className="text-[13px] font-semibold">Authorized AI apps</h3>
                      <p className="text-[11.5px] text-muted mt-1">
                        Apps you approved with OAuth. Revoking one disconnects that app from your
                        flows.
                      </p>
                      <ul className="mt-2 space-y-2">
                        {connections.map((connection) => (
                          <li
                            key={connection.id}
                            className="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-2"
                          >
                            <div className="min-w-0">
                              <p className="text-[13px] font-medium truncate">{connection.clientName}</p>
                              <p className="text-[11px] text-muted">
                                Connected {formatTokenDate(connection.createdAt)} · Last used {formatTokenDate(connection.lastUsedAt)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleRevokeConnection(connection.id)}
                              className="ds-btn ds-btn-sm shrink-0 hover:text-danger"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Revoke</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {activeTokens.length > 0 && (
                    <ul className="mt-4 space-y-2 max-w-xl">
                      {activeTokens.map((token) => (
                        <li
                          key={token.id}
                          className="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="text-[13px] font-medium truncate">{token.name}</p>
                            <p className="text-[11px] text-muted">
                              Created {formatTokenDate(token.createdAt)} · Last used {formatTokenDate(token.lastUsedAt)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleRevokeToken(token.id)}
                            className="ds-btn ds-btn-sm shrink-0 hover:text-danger"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Revoke</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <button
                    type="button"
                    onClick={() => router.push('/mcp')}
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
                  <button onClick={() => router.push('/')} className="ds-btn">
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
