'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Check,
  Copy,
  FolderOpen,
  KeyRound,
  LockKeyhole,
  Pencil,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Workflow,
} from 'lucide-react';
import { toast } from 'sonner';
import posthog, { isPostHogConfigured } from '../../lib/posthog';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';
import { useAuthStore } from '../../store/useAuthStore';
import { useSimulationsStore } from '../../store/useSimulationsStore';
import { apiFetch } from '../../lib/apiClient';
import { SITE_URL } from '../../data/seoPages';
import type { Scene } from '../../types/flow';
import { Alert, AlertDescription, AlertTitle } from '../../components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../components/ui/card';
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from '../../components/ui/empty';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '../../components/ui/field';
import { Input } from '../../components/ui/input';
import { Skeleton } from '../../components/ui/skeleton';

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

type PendingAction =
  | { kind: 'simulation'; id: string; label: string }
  | { kind: 'token'; id: string; label: string }
  | { kind: 'connection'; id: string; label: string };

function formatDate(value: string | null): string {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function SimulationCard({
  simulation,
  editing,
  draftTitle,
  draftSubtitle,
  onEditTitle,
  onEditSubtitle,
  onStartEdit,
  onSave,
  onCancelEdit,
  onOpen,
  onDuplicate,
  onCopyLink,
  onDelete,
}: {
  simulation: Scene;
  editing: boolean;
  draftTitle: string;
  draftSubtitle: string;
  onEditTitle: (value: string) => void;
  onEditSubtitle: (value: string) => void;
  onStartEdit: () => void;
  onSave: (event: React.FormEvent<HTMLFormElement>) => void;
  onCancelEdit: () => void;
  onOpen: () => void;
  onDuplicate: () => void;
  onCopyLink: () => void;
  onDelete: () => void;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{simulation.flowchartType} flow</Badge>
              {simulation.isPublicShare && simulation.shareSlug ? (
                <Badge>Public link</Badge>
              ) : null}
            </div>
            {editing ? (
              <form onSubmit={onSave} className="flex flex-col gap-3">
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor={`title-${simulation.id}`}>Title</FieldLabel>
                    <Input
                      id={`title-${simulation.id}`}
                      value={draftTitle}
                      maxLength={120}
                      onChange={(event) => onEditTitle(event.target.value)}
                      autoFocus
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`subtitle-${simulation.id}`}>Subtitle</FieldLabel>
                    <Input
                      id={`subtitle-${simulation.id}`}
                      value={draftSubtitle}
                      maxLength={160}
                      placeholder="A short note about this flow"
                      onChange={(event) => onEditSubtitle(event.target.value)}
                    />
                  </Field>
                </FieldGroup>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" size="sm">
                    <Check data-icon="inline-start" />
                    Save changes
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={onCancelEdit}>
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <>
                <CardTitle className="truncate text-base">{simulation.title}</CardTitle>
                {simulation.subtitle ? (
                  <CardDescription className="mt-1 truncate">{simulation.subtitle}</CardDescription>
                ) : null}
              </>
            )}
          </div>
          <Avatar className="size-9 shrink-0 rounded-lg">
            <AvatarFallback className="rounded-lg bg-accent text-accent-foreground">
              F
            </AvatarFallback>
          </Avatar>
        </div>
      </CardHeader>
      {!editing ? (
        <>
          <CardContent className="flex flex-1 flex-col gap-4 pt-4">
            {simulation.description ? (
              <p className="line-clamp-2 min-h-10 text-sm leading-relaxed text-muted-foreground">
                {simulation.description}
              </p>
            ) : (
              <p className="min-h-10 text-sm text-muted-foreground">
                No description added yet.
              </p>
            )}
            <dl className="grid grid-cols-3 divide-x rounded-lg border bg-muted/30">
              <div className="px-3 py-2.5">
                <dt className="text-xs text-muted-foreground">Nodes</dt>
                <dd className="mt-1 font-mono text-sm font-medium">{simulation.nodes?.length ?? 0}</dd>
              </div>
              <div className="px-3 py-2.5">
                <dt className="text-xs text-muted-foreground">Connections</dt>
                <dd className="mt-1 font-mono text-sm font-medium">{simulation.edges?.length ?? 0}</dd>
              </div>
              <div className="px-3 py-2.5">
                <dt className="text-xs text-muted-foreground">Updated</dt>
                <dd className="mt-1 truncate text-sm font-medium">{formatDate(simulation.updatedAt ?? null)}</dd>
              </div>
            </dl>
          </CardContent>
          <CardFooter className="flex flex-wrap justify-between gap-2">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" aria-label="Rename flow" onClick={onStartEdit}>
                <Pencil />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label="Duplicate flow" onClick={onDuplicate}>
                <Copy />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Copy public link"
                disabled={!simulation.shareSlug}
                onClick={onCopyLink}
              >
                <Copy />
              </Button>
              <Button
                variant="destructive"
                size="icon-sm"
                aria-label="Delete flow"
                onClick={onDelete}
              >
                <Trash2 />
              </Button>
            </div>
            <Button size="sm" variant="outline" onClick={onOpen}>
              <Play data-icon="inline-start" />
              Open flow
            </Button>
          </CardFooter>
        </>
      ) : null}
    </Card>
  );
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onOpenAuthModal }) => {
  const { currentUser, isAuthenticated, initializing } = useAuthStore();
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
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSubtitle, setDraftSubtitle] = useState('');
  const [tokenName, setTokenName] = useState('');
  const [newToken, setNewToken] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const simulations = currentUser ? getUserSimulations(currentUser.id) : [];
  const filteredSimulations = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return simulations;
    return simulations.filter((simulation) =>
      [simulation.title, simulation.subtitle, simulation.description, simulation.category]
        .filter(Boolean)
        .some((value) => value?.toLowerCase().includes(search))
    );
  }, [query, simulations]);

  const tokensQuery = useQuery({
    queryKey: ['dashboard-mcp-tokens', currentUser?.id],
    enabled: Boolean(isAuthenticated && currentUser),
    queryFn: () => apiFetch<{ tokens: McpTokenRecord[] }>('/api/mcp/tokens'),
  });
  const connectionsQuery = useQuery({
    queryKey: ['dashboard-oauth-connections', currentUser?.id],
    enabled: Boolean(isAuthenticated && currentUser),
    queryFn: () => apiFetch<{ connections: OAuthConnectionRecord[] }>('/api/oauth/connections'),
  });

  const createTokenMutation = useMutation({
    mutationFn: (name: string) =>
      apiFetch<{ token: string; record: McpTokenRecord }>('/api/mcp/tokens', {
        method: 'POST',
        body: JSON.stringify({ name }),
      }),
    onSuccess: async (result) => {
      setNewToken(result.token);
      setTokenName('');
      await queryClient.invalidateQueries({ queryKey: ['dashboard-mcp-tokens', currentUser?.id] });
      toast.success('MCP token created.');
    },
    onError: (mutationError) => {
      toast.error(mutationError instanceof Error ? mutationError.message : 'Could not create MCP token.');
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (action: Extract<PendingAction, { kind: 'token' | 'connection' }>) => {
      const path =
        action.kind === 'token'
          ? `/api/mcp/tokens/${encodeURIComponent(action.id)}`
          : `/api/oauth/connections/${encodeURIComponent(action.id)}`;
      return apiFetch(path, { method: 'DELETE' });
    },
    onSuccess: async (_result, action) => {
      const key =
        action.kind === 'token'
          ? ['dashboard-mcp-tokens', currentUser?.id]
          : ['dashboard-oauth-connections', currentUser?.id];
      await queryClient.invalidateQueries({ queryKey: key });
      toast.success(action.kind === 'token' ? 'MCP token revoked.' : 'App connection revoked.');
    },
    onError: (mutationError) => {
      toast.error(mutationError instanceof Error ? mutationError.message : 'Could not revoke access.');
    },
  });

  const handleNewSimulation = () => {
    if (!currentUser) {
      onOpenAuthModal('signup');
      return;
    }
    if (isPostHogConfigured) posthog.capture('new_simulation_started', { source: 'dashboard' });
    const blank = createBlankSimulation(currentUser, 'My New Flowchart Simulation', 'process');
    router.push(`/simulator/${encodeURIComponent(blank.id)}`);
  };

  const handleOpenSimulation = (id: string) => {
    if (isPostHogConfigured) posthog.capture('simulation_opened', { scene_id: id, source: 'dashboard' });
    router.push(`/simulator/${encodeURIComponent(id)}`);
  };

  const handleCopyLink = async (simulation: Scene) => {
    if (!simulation.shareSlug) return;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/simulator?share=${encodeURIComponent(simulation.shareSlug)}`
      );
      toast.success('Public link copied.');
    } catch {
      toast.error('The public link could not be copied.');
    }
  };

  const handleStartRename = (simulation: Scene) => {
    setEditingId(simulation.id);
    setDraftTitle(simulation.title);
    setDraftSubtitle(simulation.subtitle || '');
  };

  const handleRename = (event: React.FormEvent<HTMLFormElement>, simulation: Scene) => {
    event.preventDefault();
    const title = draftTitle.trim();
    if (!title) {
      toast.error('Enter a title before saving.');
      return;
    }
    renameSimulation(simulation.id, title, draftSubtitle.trim());
    setEditingId(null);
    toast.success('Flow details saved.');
  };

  const confirmPendingAction = async () => {
    if (!pendingAction) return;
    if (pendingAction.kind === 'simulation') {
      if (!currentUser) return;
      if (isPostHogConfigured) {
        posthog.capture('simulation_delete_requested', {
          scene_id: pendingAction.id,
          source: 'dashboard',
        });
      }
      const result = deleteSimulation(pendingAction.id, currentUser.id);
      setPendingAction(null);
      if (result.success) toast.success(`Deleted “${pendingAction.label}”.`);
      else toast.error(result.error || 'Could not delete this flow.');
      return;
    }
    try {
      await revokeMutation.mutateAsync(pendingAction);
      setPendingAction(null);
    } catch {
      // The mutation handler reports the failure and leaves the confirmation open.
    }
  };

  const tokenRows = tokensQuery.data?.tokens ?? [];
  const connectionRows = connectionsQuery.data?.connections ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader active="dashboard" onOpenAuthModal={onOpenAuthModal} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {initializing ? (
          <div className="mx-auto flex min-h-96 max-w-4xl flex-col gap-5">
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-8 w-40" />
            <div className="grid gap-4 md:grid-cols-2">
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        ) : !isAuthenticated || !currentUser ? (
          <Empty className="mx-auto min-h-[420px] max-w-2xl border bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <LockKeyhole />
              </EmptyMedia>
              <EmptyTitle>Sign in to open your workspace</EmptyTitle>
              <EmptyDescription>
                Your flows and MCP access settings live here. Sign in to manage what you have saved.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent className="flex-row justify-center">
              <Button variant="outline" onClick={() => onOpenAuthModal('signin')}>Sign in</Button>
              <Button onClick={() => onOpenAuthModal('signup')}>Create account</Button>
            </EmptyContent>
          </Empty>
        ) : (
          <div className="flex flex-col gap-8">
            <section className="relative overflow-hidden rounded-2xl border bg-card px-5 py-6 sm:px-8 sm:py-8">
              <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[42%] opacity-70 md:block" aria-hidden="true">
                <svg className="h-full w-full" viewBox="0 0 400 180" fill="none">
                  <path d="M22 124H133L189 68H278L330 120H394" stroke="var(--color-line-strong)" strokeWidth="1.5" />
                  <path d="M133 124V164M278 68V24" stroke="var(--color-line-strong)" strokeWidth="1.5" />
                  <circle cx="22" cy="124" r="5" fill="var(--color-accent)" />
                  <circle cx="133" cy="124" r="5" fill="var(--color-panel)" stroke="var(--color-accent)" strokeWidth="2" />
                  <circle cx="189" cy="68" r="5" fill="var(--color-panel)" stroke="var(--color-accent)" strokeWidth="2" />
                  <circle cx="278" cy="68" r="5" fill="var(--color-panel)" stroke="var(--color-accent)" strokeWidth="2" />
                  <circle cx="330" cy="120" r="5" fill="var(--color-accent)" />
                  <circle cx="133" cy="164" r="4" fill="var(--color-line-strong)" />
                  <circle cx="278" cy="24" r="4" fill="var(--color-line-strong)" />
                </svg>
              </div>
              <div className="relative max-w-2xl">
                <div className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  <span className="size-2 rounded-full bg-primary" />
                  Workspace / {currentUser.name}
                </div>
                <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Your flow library</h1>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                      Build, revisit, and share the systems you have mapped. Your latest work stays close at hand.
                    </p>
                  </div>
                  <Button onClick={handleNewSimulation}>
                    <Plus data-icon="inline-start" />
                    New flow
                  </Button>
                </div>
                <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 border-t pt-4 text-sm">
                  <span><strong className="font-mono">{simulations.length}</strong> saved flows</span>
                  <span className="text-muted-foreground">
                    <strong className="font-mono text-foreground">
                      {simulations.reduce((total, simulation) => total + (simulation.nodes?.length ?? 0), 0)}
                    </strong>{' '}
                    mapped nodes
                  </span>
                  <span className="text-muted-foreground">
                    <strong className="font-mono text-foreground">
                      {simulations.filter((simulation) => simulation.isPublicShare && simulation.shareSlug).length}
                    </strong>{' '}
                    public links
                  </span>
                </div>
              </div>
            </section>

            <section aria-labelledby="flows-heading" className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">Library</p>
                  <h2 id="flows-heading" className="mt-1 text-xl font-semibold tracking-tight">Saved flows</h2>
                </div>
                <label className="relative block w-full sm:max-w-xs">
                  <span className="sr-only">Search saved flows</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search flows"
                    className="pl-9"
                  />
                </label>
              </div>

              {error ? (
                <Alert variant="destructive">
                  <AlertTitle>Flows could not be refreshed</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}

              {loading ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {[0, 1].map((item) => (
                    <Card key={item}>
                      <CardHeader className="gap-3">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-6 w-2/3" />
                      </CardHeader>
                      <CardContent className="flex flex-col gap-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-12 w-full" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : filteredSimulations.length === 0 ? (
                <Empty className="min-h-64 border bg-card">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      {query ? <Search /> : <FolderOpen />}
                    </EmptyMedia>
                    <EmptyTitle>{query ? 'No matching flows' : 'Your library is ready for its first flow'}</EmptyTitle>
                    <EmptyDescription>
                      {query
                        ? 'Try another title or clear the search to see your full library.'
                        : 'Start from a blank canvas, or explore examples and save a copy to your workspace.'}
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent className="flex-row justify-center">
                    {query ? (
                      <Button variant="outline" onClick={() => setQuery('')}>Clear search</Button>
                    ) : (
                      <>
                        <Button onClick={handleNewSimulation}>
                          <Plus data-icon="inline-start" />
                          Create a flow
                        </Button>
                        <Button variant="outline" onClick={() => router.push('/')}>Browse examples</Button>
                      </>
                    )}
                  </EmptyContent>
                </Empty>
              ) : (
                <div className="grid min-w-0 gap-4 md:grid-cols-2">
                  {filteredSimulations.map((simulation) => (
                    <SimulationCard
                      key={simulation.id}
                      simulation={simulation}
                      editing={editingId === simulation.id}
                      draftTitle={draftTitle}
                      draftSubtitle={draftSubtitle}
                      onEditTitle={setDraftTitle}
                      onEditSubtitle={setDraftSubtitle}
                      onStartEdit={() => handleStartRename(simulation)}
                      onSave={(event) => handleRename(event, simulation)}
                      onCancelEdit={() => setEditingId(null)}
                      onOpen={() => handleOpenSimulation(simulation.id)}
                      onDuplicate={() => {
                        if (isPostHogConfigured) {
                          posthog.capture('simulation_duplicated', {
                            scene_id: simulation.id,
                            source: 'dashboard',
                          });
                        }
                        duplicateSimulation(simulation, currentUser);
                        toast.success(`Duplicated “${simulation.title}”.`);
                      }}
                      onCopyLink={() => void handleCopyLink(simulation)}
                      onDelete={() =>
                        setPendingAction({
                          kind: 'simulation',
                          id: simulation.id,
                          label: simulation.title,
                        })
                      }
                    />
                  ))}
                </div>
              )}
            </section>

            <section aria-labelledby="mcp-heading" className="flex flex-col gap-4 border-t pt-7">
              <div className="flex flex-col gap-1">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">Connected tools</p>
                <h2 id="mcp-heading" className="text-xl font-semibold tracking-tight">MCP access</h2>
                <p className="max-w-2xl text-sm text-muted-foreground">
                  Manage personal bearer tokens and apps you approved through OAuth. Token values are shown only once.
                </p>
              </div>
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <KeyRound />
                      Bearer tokens
                    </CardTitle>
                    <CardDescription>
                      Use a token with <code>Authorization: Bearer</code> when connecting an MCP client.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        const name = tokenName.trim();
                        if (name) createTokenMutation.mutate(name);
                      }}
                    >
                      <FieldGroup>
                        <Field>
                          <FieldLabel htmlFor="mcp-token-name">Token name</FieldLabel>
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <Input
                              id="mcp-token-name"
                              value={tokenName}
                              maxLength={80}
                              placeholder="For example, Cursor"
                              onChange={(event) => setTokenName(event.target.value)}
                            />
                            <Button
                              type="submit"
                              disabled={createTokenMutation.isPending || !tokenName.trim()}
                            >
                              <Plus data-icon="inline-start" />
                              Create token
                            </Button>
                          </div>
                          <FieldDescription>
                            MCP endpoint: <code>{new URL('/api/mcp', SITE_URL).toString()}</code>
                          </FieldDescription>
                        </Field>
                      </FieldGroup>
                    </form>
                    {newToken ? (
                      <Alert>
                        <KeyRound />
                        <AlertTitle>Copy this token now</AlertTitle>
                        <AlertDescription className="flex flex-col gap-3">
                          <code className="break-all rounded-md border bg-background p-3 text-xs text-foreground">{newToken}</code>
                          <Button
                            type="button"
                            variant="outline"
                            className="self-start"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(newToken);
                                toast.success('Token copied.');
                              } catch {
                                toast.error('The token could not be copied.');
                              }
                            }}
                          >
                            <Copy data-icon="inline-start" />
                            Copy token
                          </Button>
                        </AlertDescription>
                      </Alert>
                    ) : null}
                    {tokensQuery.isError ? (
                      <Alert variant="destructive">
                        <AlertTitle>Tokens could not be loaded</AlertTitle>
                        <AlertDescription>
                          {tokensQuery.error instanceof Error ? tokensQuery.error.message : 'Try refreshing the page.'}
                        </AlertDescription>
                      </Alert>
                    ) : tokensQuery.isPending ? (
                      <Skeleton className="h-20 w-full" />
                    ) : tokenRows.length === 0 ? (
                      <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                        No bearer tokens yet. Create one when you are ready to connect a client.
                      </p>
                    ) : (
                      <ul className="flex flex-col gap-2">
                        {tokenRows.map((token) => (
                          <li key={token.id} className="flex min-w-0 items-center justify-between gap-3 rounded-lg border p-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{token.name}</p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                Created {formatDate(token.createdAt)} · Last used {formatDate(token.lastUsedAt)}
                              </p>
                            </div>
                            {token.revokedAt ? (
                              <Badge variant="outline">Revoked</Badge>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setPendingAction({ kind: 'token', id: token.id, label: token.name })}
                              >
                                Revoke
                              </Button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                  <CardFooter className="justify-between gap-3">
                    <span className="text-xs text-muted-foreground">Keep tokens private and revoke unused access.</span>
                    <Button size="sm" variant="ghost" onClick={() => router.push('/mcp')}>
                      Setup guide
                      <ArrowUpRight data-icon="inline-end" />
                    </Button>
                  </CardFooter>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ShieldCheck />
                      Authorized apps
                    </CardTitle>
                    <CardDescription>
                      Apps that you connected to Janut with OAuth can access your saved flows.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {connectionsQuery.isError ? (
                      <Alert variant="destructive">
                        <AlertTitle>Connections could not be loaded</AlertTitle>
                        <AlertDescription>
                          {connectionsQuery.error instanceof Error
                            ? connectionsQuery.error.message
                            : 'Try refreshing the page.'}
                        </AlertDescription>
                      </Alert>
                    ) : connectionsQuery.isPending ? (
                      <div className="flex flex-col gap-2">
                        <Skeleton className="h-14 w-full" />
                        <Skeleton className="h-14 w-full" />
                      </div>
                    ) : connectionRows.length === 0 ? (
                      <Empty className="min-h-48 border bg-muted/20">
                        <EmptyHeader>
                          <EmptyMedia variant="icon"><ShieldCheck /></EmptyMedia>
                          <EmptyTitle>No apps connected</EmptyTitle>
                          <EmptyDescription>
                            Apps will appear here after you approve their Janut sign-in request.
                          </EmptyDescription>
                        </EmptyHeader>
                      </Empty>
                    ) : (
                      <ul className="flex flex-col gap-2">
                        {connectionRows.map((connection) => (
                          <li key={connection.id} className="flex min-w-0 items-center justify-between gap-3 rounded-lg border p-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{connection.clientName}</p>
                              <p className="mt-1 truncate text-xs text-muted-foreground">
                                {connection.scope || 'MCP access'} · Connected {formatDate(connection.createdAt)}
                              </p>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setPendingAction({
                                  kind: 'connection',
                                  id: connection.id,
                                  label: connection.clientName,
                                })
                              }
                            >
                              Revoke
                            </Button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                  <CardFooter>
                    <p className="text-xs text-muted-foreground">
                      Revoking a connection prevents that app from using your flows.
                    </p>
                  </CardFooter>
                </Card>
              </div>
            </section>
          </div>
        )}
      </main>
      <SiteFooter />
      <AlertDialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open && !revokeMutation.isPending) setPendingAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction?.kind === 'simulation'
                ? 'Delete this flow?'
                : pendingAction?.kind === 'token'
                  ? 'Revoke this token?'
                  : 'Disconnect this app?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.kind === 'simulation'
                ? `“${pendingAction.label}” will be permanently deleted from your library.`
                : pendingAction?.kind === 'token'
                  ? `“${pendingAction.label}” will stop working immediately.`
                  : `“${pendingAction?.label}” will lose access to your saved flows.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={revokeMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={revokeMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                void confirmPendingAction();
              }}
            >
              {revokeMutation.isPending ? 'Working…' : pendingAction?.kind === 'simulation' ? 'Delete flow' : 'Revoke access'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
