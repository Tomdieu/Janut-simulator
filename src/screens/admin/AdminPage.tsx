'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Boxes,
  Copy,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  MoreHorizontal,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  Workflow,
} from 'lucide-react';
import { toast } from 'sonner';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';
import { JanutMark } from '../../components/brand/JanutMark';
import { useAuthStore } from '../../store/useAuthStore';
import { apiFetch } from '../../lib/apiClient';
import posthog, { isPostHogConfigured } from '../../lib/posthog';
import {
  adminDeleteOAuthClient,
  adminDeleteSimulation,
  adminDeleteUser,
  adminRevokeMcpToken,
  adminRevokeOAuthConnection,
  adminUnpublishSimulation,
  adminUpdateUser,
  type AdminData,
  type AdminMcpTokenSummary,
  type AdminOAuthClientSummary,
  type AdminOAuthConnectionSummary,
  type AdminSimulationSummary,
  type AdminUserSummary,
} from '../../lib/adminApi';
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
  CardHeader,
  CardTitle,
} from '../../components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '../../components/ui/empty';
import { Input } from '../../components/ui/input';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '../../components/ui/sidebar';
import { Skeleton } from '../../components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';

interface AdminPageProps {
  onOpenAuthModal: (mode?: 'signin' | 'signup') => void;
}

type AdminSection = 'overview' | 'simulations' | 'users' | 'access';
type AdminAction =
  | { kind: 'unpublish-simulation'; id: string; label: string }
  | { kind: 'delete-simulation'; id: string; label: string }
  | { kind: 'delete-user'; id: string; label: string }
  | { kind: 'set-admin'; id: string; label: string; value: boolean }
  | { kind: 'revoke-token'; id: string; label: string }
  | { kind: 'revoke-connection'; id: string; label: string }
  | { kind: 'delete-client'; id: string; label: string };

const ADMIN_QUERY_KEY = ['admin-records'] as const;

const NAV_ITEMS: Array<{ id: AdminSection; title: string; href: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', title: 'Overview', href: '/admin', icon: LayoutDashboard },
  { id: 'simulations', title: 'Flows', href: '/admin/simulations', icon: Workflow },
  { id: 'users', title: 'Users', href: '/admin/users', icon: Users },
  { id: 'access', title: 'MCP access', href: '/admin/access', icon: KeyRound },
];

function formatDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function userInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U';
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: number;
  detail: string;
  icon: typeof Boxes;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardDescription>{label}</CardDescription>
          <CardTitle className="font-mono text-2xl tracking-tight">{value.toLocaleString()}</CardTitle>
        </div>
        <span className="flex size-9 items-center justify-center rounded-lg border bg-muted/40 text-muted-foreground">
          <Icon />
        </span>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}

function EmptyTable({ title, description }: { title: string; description: string }) {
  return (
    <Empty className="min-h-52 border bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon"><Search /></EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

function RowActions({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button type="button" variant="ghost" size="icon-sm" aria-label={`Actions for ${label}`} />}
      >
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {children}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const AdminPage: React.FC<AdminPageProps> = ({ onOpenAuthModal }) => {
  const { currentUser, isAuthenticated, initializing, logout } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [pendingAction, setPendingAction] = useState<AdminAction | null>(null);

  const section: AdminSection = pathname.startsWith('/admin/simulations')
    ? 'simulations'
    : pathname.startsWith('/admin/users')
      ? 'users'
      : pathname.startsWith('/admin/access')
        ? 'access'
        : 'overview';
  const isAdmin = Boolean(currentUser?.isAdmin);

  useEffect(() => {
    if (isAdmin && isAuthenticated && isPostHogConfigured) {
      posthog.capture('admin_dashboard_opened');
    }
  }, [isAdmin, isAuthenticated]);

  const recordsQuery = useQuery({
    queryKey: ADMIN_QUERY_KEY,
    enabled: Boolean(isAuthenticated && isAdmin),
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
    queryFn: async () => {
      const result = await apiFetch<{ data: AdminData }>('/api/admin', { cache: 'no-store' });
      return result.data;
    },
  });

  const actionMutation = useMutation({
    mutationFn: async (action: AdminAction) => {
      const result =
        action.kind === 'unpublish-simulation'
          ? await adminUnpublishSimulation(action.id)
          : action.kind === 'delete-simulation'
            ? await adminDeleteSimulation(action.id)
            : action.kind === 'delete-user'
              ? await adminDeleteUser(action.id)
              : action.kind === 'set-admin'
                ? await adminUpdateUser(action.id, action.value)
                : action.kind === 'revoke-token'
                  ? await adminRevokeMcpToken(action.id)
                  : action.kind === 'revoke-connection'
                    ? await adminRevokeOAuthConnection(action.id)
                    : await adminDeleteOAuthClient(action.id);
      if (!result.success) throw new Error(result.error || 'The action could not be completed.');
      return action;
    },
    onSuccess: async (action) => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEY });
      setPendingAction(null);
      const successMessage =
        action.kind === 'unpublish-simulation'
          ? `Removed public link from “${action.label}”.`
          : action.kind === 'delete-simulation'
            ? `Deleted “${action.label}”.`
            : action.kind === 'delete-user'
              ? `Deleted “${action.label}”.`
              : action.kind === 'set-admin'
                ? `${action.value ? 'Granted' : 'Removed'} admin access for “${action.label}”.`
                : action.kind === 'revoke-token'
                  ? `Revoked token “${action.label}”.`
                  : action.kind === 'revoke-connection'
                    ? `Disconnected “${action.label}”.`
                    : `Deleted OAuth client “${action.label}”.`;
      toast.success(successMessage);
      if (isPostHogConfigured && action.kind === 'unpublish-simulation') {
        posthog.capture('admin_simulation_unpublished', { scene_id: action.id });
      }
      if (isPostHogConfigured && action.kind === 'delete-simulation') {
        posthog.capture('admin_simulation_deleted', { scene_id: action.id });
      }
    },
    onError: (mutationError) => {
      toast.error(mutationError instanceof Error ? mutationError.message : 'The action could not be completed.');
    },
  });

  const data = recordsQuery.data;
  const search = query.trim().toLowerCase();
  const simulations = useMemo(() => {
    const rows = data?.simulations ?? [];
    if (!search) return rows;
    return rows.filter((simulation) =>
      [
        simulation.title,
        simulation.ownerName,
        simulation.ownerEmail,
        simulation.ownerId,
        simulation.category,
        simulation.shareSlug,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(search))
    );
  }, [data?.simulations, search]);
  const users = useMemo(() => {
    const rows = data?.users ?? [];
    if (!search) return rows;
    return rows.filter((user) =>
      [user.name, user.email, user.id, user.role, ...user.linkedAccounts.map((account) => account.provider)]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(search))
    );
  }, [data?.users, search]);
  const mcpTokens = useMemo(() => {
    const rows = data?.mcpTokens ?? [];
    if (!search) return rows;
    return rows.filter((token) =>
      [token.name, token.userName, token.userEmail].some((value) => value?.toLowerCase().includes(search))
    );
  }, [data?.mcpTokens, search]);
  const oauthClients = useMemo(() => {
    const rows = data?.oauthClients ?? [];
    if (!search) return rows;
    return rows.filter((client) =>
      [client.name, client.id, ...client.redirectUris].some((value) => value.toLowerCase().includes(search))
    );
  }, [data?.oauthClients, search]);
  const oauthConnections = useMemo(() => {
    const rows = data?.oauthConnections ?? [];
    if (!search) return rows;
    return rows.filter((connection) =>
      [connection.clientName, connection.userName, connection.userEmail, connection.scope]
        .some((value) => value?.toLowerCase().includes(search))
    );
  }, [data?.oauthConnections, search]);

  const copyPublicLink = async (simulation: AdminSimulationSummary) => {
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

  const requestAction = (action: AdminAction) => setPendingAction(action);

  if (initializing) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader active="admin" onOpenAuthModal={onOpenAuthModal} />
        <main className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-12">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-64 w-full" />
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (!isAuthenticated || !currentUser) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader active="admin" onOpenAuthModal={onOpenAuthModal} />
        <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-5 py-12">
          <Empty className="mx-auto min-h-80 max-w-xl border bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon"><LockKeyhole /></EmptyMedia>
              <EmptyTitle>Admin access</EmptyTitle>
              <EmptyDescription>Sign in with an admin account to manage Janut records.</EmptyDescription>
            </EmptyHeader>
            <Button onClick={() => onOpenAuthModal('signin')}>Sign in</Button>
          </Empty>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader active="admin" onOpenAuthModal={onOpenAuthModal} />
        <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-5 py-12">
          <Empty className="mx-auto min-h-80 max-w-xl border bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon"><ShieldCheck /></EmptyMedia>
              <EmptyTitle>This area is for admins</EmptyTitle>
              <EmptyDescription>
                You are signed in as {currentUser.email || currentUser.name}. Ask an administrator to grant access.
              </EmptyDescription>
            </EmptyHeader>
            <Button variant="outline" onClick={() => router.push('/dashboard')}>Go to your workspace</Button>
          </Empty>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const sectionTitle = NAV_ITEMS.find((item) => item.id === section)?.title ?? 'Overview';
  const currentUserId = currentUser.id;

  return (
    <SidebarProvider>
      <Sidebar collapsible="offcanvas">
        <SidebarHeader className="p-4">
          <Link href="/" className="flex items-center gap-2.5 rounded-md px-1 py-1.5">
            <JanutMark />
            <span className="font-semibold tracking-tight">Janut</span>
            <Badge variant="outline" className="ml-auto">Ops</Badge>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      render={<Link href={item.href} />}
                      isActive={section === item.id}
                    >
                      <Icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="p-3">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={<Link href="/dashboard" />}
                tooltip="Open your workspace"
              >
                <ArrowUpRight />
                <span>My workspace</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={() => void logout()} tooltip="Sign out">
                <LogOut />
                <span>Sign out</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <div className="mt-2 truncate border-t px-2 pt-3 text-xs text-muted-foreground">
            Signed in as {currentUser.name}
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="min-w-0 bg-background">
        <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background/90 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <SidebarTrigger aria-label="Toggle navigation" />
            <span className="text-muted-foreground">/</span>
            <span className="truncate text-sm font-medium">{sectionTitle}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" render={<Link href="/dashboard" />} nativeButton={false}>
              Workspace
              <ArrowUpRight data-icon="inline-end" />
            </Button>
            <Avatar className="size-8">
              <AvatarFallback>{userInitials(currentUser.name)}</AvatarFallback>
            </Avatar>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <section className="relative overflow-hidden rounded-2xl border bg-card px-5 py-6 sm:px-7">
            <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[38%] md:block" aria-hidden="true">
              <svg className="h-full w-full" viewBox="0 0 360 150" fill="none">
                <path d="M12 102H112L161 53H243L294 104H358M112 102V140M243 53V12" stroke="var(--color-line-strong)" strokeWidth="1.5" />
                <circle cx="12" cy="102" r="4" fill="var(--color-accent)" />
                <circle cx="112" cy="102" r="4" fill="var(--color-panel)" stroke="var(--color-accent)" strokeWidth="2" />
                <circle cx="161" cy="53" r="4" fill="var(--color-panel)" stroke="var(--color-accent)" strokeWidth="2" />
                <circle cx="243" cy="53" r="4" fill="var(--color-panel)" stroke="var(--color-accent)" strokeWidth="2" />
                <circle cx="294" cy="104" r="4" fill="var(--color-accent)" />
                <circle cx="112" cy="140" r="3" fill="var(--color-line-strong)" />
                <circle cx="243" cy="12" r="3" fill="var(--color-line-strong)" />
              </svg>
            </div>
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="mb-3 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  <ShieldCheck />
                  Janut / Operations
                </p>
                <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                  {section === 'overview' ? 'System register' : sectionTitle}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  {section === 'overview'
                    ? 'A live view of flows, people, and the access paths connected to your workspace.'
                    : section === 'simulations'
                      ? 'Review saved flow models, public links, owners, and recent changes.'
                      : section === 'users'
                        ? 'Manage account access and review what each person owns.'
                        : 'Review and revoke MCP tokens, OAuth connections, and registered clients.'}
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => void recordsQuery.refetch()}
                disabled={recordsQuery.isFetching}
              >
                <RefreshCw data-icon="inline-start" className={recordsQuery.isFetching ? 'animate-spin' : undefined} />
                Refresh records
              </Button>
            </div>
          </section>

          {recordsQuery.isError ? (
            <Alert variant="destructive">
              <AlertTitle>Admin records could not be loaded</AlertTitle>
              <AlertDescription>
                {recordsQuery.error instanceof Error
                  ? recordsQuery.error.message
                  : 'Check your connection and try again.'}
              </AlertDescription>
            </Alert>
          ) : null}

          {recordsQuery.isPending ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-32" />)}
              <Skeleton className="h-72 sm:col-span-2 xl:col-span-4" />
            </div>
          ) : data ? (
            <>
              {section === 'overview' ? (
                <OverviewSection data={data} onNavigate={(target) => router.push(`/admin/${target === 'overview' ? '' : target}`)} />
              ) : null}
              {section === 'simulations' ? (
                <SimulationsSection
                  simulations={simulations}
                  search={query}
                  onSearch={setQuery}
                  onOpen={(simulation) => router.push(`/simulator/${encodeURIComponent(simulation.id)}`)}
                  onCopy={(simulation) => void copyPublicLink(simulation)}
                  onAction={requestAction}
                />
              ) : null}
              {section === 'users' ? (
                <UsersSection
                  users={users}
                  currentUserId={currentUserId}
                  search={query}
                  onSearch={setQuery}
                  onAction={requestAction}
                />
              ) : null}
              {section === 'access' ? (
                <AccessSection
                  tokens={mcpTokens}
                  clients={oauthClients}
                  connections={oauthConnections}
                  search={query}
                  onSearch={setQuery}
                  onAction={requestAction}
                />
              ) : null}
            </>
          ) : null}
        </main>
      </SidebarInset>

      <AlertDialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open && !actionMutation.isPending) setPendingAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{getActionTitle(pendingAction)}</AlertDialogTitle>
            <AlertDialogDescription>{getActionDescription(pendingAction)}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={actionMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (pendingAction) actionMutation.mutate(pendingAction);
              }}
            >
              {actionMutation.isPending ? 'Working…' : getActionButtonLabel(pendingAction)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarProvider>
  );
};

function getActionTitle(action: AdminAction | null): string {
  if (!action) return 'Confirm action';
  if (action.kind === 'unpublish-simulation') return 'Remove public link?';
  if (action.kind === 'delete-simulation') return 'Delete this flow?';
  if (action.kind === 'delete-user') return 'Delete this user?';
  if (action.kind === 'set-admin') return action.value ? 'Grant admin access?' : 'Remove admin access?';
  if (action.kind === 'revoke-token') return 'Revoke this token?';
  if (action.kind === 'revoke-connection') return 'Disconnect this app?';
  return 'Delete this OAuth client?';
}

function getActionDescription(action: AdminAction | null): string {
  if (!action) return '';
  if (action.kind === 'unpublish-simulation') {
    return `“${action.label}” will no longer be reachable through its public link.`;
  }
  if (action.kind === 'delete-simulation') {
    return `“${action.label}” and its saved flow data will be permanently deleted.`;
  }
  if (action.kind === 'delete-user') {
    return `“${action.label}” and the records owned by this account will be permanently deleted.`;
  }
  if (action.kind === 'set-admin') {
    return action.value
      ? `“${action.label}” will be able to access the admin console.`
      : `“${action.label}” will lose access to the admin console.`;
  }
  if (action.kind === 'revoke-token') return `The bearer token “${action.label}” will stop working immediately.`;
  if (action.kind === 'revoke-connection') return `“${action.label}” will lose access to the connected user's flows.`;
  return `Deleting “${action.label}” also removes its authorization codes and connections.`;
}

function getActionButtonLabel(action: AdminAction | null): string {
  if (!action) return 'Confirm';
  if (action.kind === 'unpublish-simulation') return 'Remove link';
  if (action.kind === 'set-admin') return action.value ? 'Grant access' : 'Remove access';
  if (action.kind === 'revoke-token' || action.kind === 'revoke-connection') return 'Revoke access';
  if (action.kind === 'delete-simulation' || action.kind === 'delete-user' || action.kind === 'delete-client') {
    return 'Delete permanently';
  }
  return 'Confirm';
}

function OverviewSection({
  data,
  onNavigate,
}: {
  data: AdminData;
  onNavigate: (section: AdminSection) => void;
}) {
  const recent = data.simulations.slice(0, 6);
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Saved flows" value={data.totals.simulations} detail={`${data.totals.publicLinks} public links`} icon={Workflow} />
        <MetricCard label="Accounts" value={data.totals.users} detail={`${data.totals.linkedAccounts} identity links`} icon={Users} />
        <MetricCard label="MCP tokens" value={data.totals.mcpTokens} detail={`${data.totals.activeMcpTokens} active`} icon={KeyRound} />
        <MetricCard label="OAuth clients" value={data.totals.oauthClients} detail={`${data.totals.activeOAuthConnections} active connections`} icon={ShieldCheck} />
      </div>
      <Card>
        <CardHeader className="flex-row items-end justify-between gap-3">
          <div>
            <CardTitle>Recently changed flows</CardTitle>
            <CardDescription>Latest saved models across the workspace.</CardDescription>
          </div>
          <Button size="sm" variant="outline" onClick={() => onNavigate('simulations')}>
            All flows
            <ArrowUpRight data-icon="inline-end" />
          </Button>
        </CardHeader>
        {recent.length === 0 ? (
          <CardContent>
            <EmptyTable title="No flows yet" description="Saved flow models will appear here." />
          </CardContent>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Flow</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Shape</TableHead>
                <TableHead>Visibility</TableHead>
                <TableHead className="text-right">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recent.map((simulation) => (
                <TableRow key={simulation.id}>
                  <TableCell>
                    <div className="min-w-48">
                      <p className="truncate font-medium">{simulation.title}</p>
                      <p className="truncate font-mono text-xs text-muted-foreground">{simulation.id}</p>
                    </div>
                  </TableCell>
                  <TableCell>{simulation.ownerName || 'Unknown'}</TableCell>
                  <TableCell className="font-mono text-xs">{simulation.nodeCount} / {simulation.edgeCount}</TableCell>
                  <TableCell>
                    <VisibilityBadge isPublic={simulation.isPublic} />
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">{formatDate(simulation.updatedAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      <div className="grid gap-3 md:grid-cols-3">
        <QuickLink title="Manage people" description="Review users and admin access." icon={Users} onClick={() => onNavigate('users')} />
        <QuickLink title="Review connected tools" description="Revoke tokens and app access." icon={KeyRound} onClick={() => onNavigate('access')} />
        <QuickLink title="Browse all flows" description="Review visibility and ownership." icon={Workflow} onClick={() => onNavigate('simulations')} />
      </div>
    </div>
  );
}

function QuickLink({
  title,
  description,
  icon: Icon,
  onClick,
}: {
  title: string;
  description: string;
  icon: typeof Users;
  onClick: () => void;
}) {
  return (
    <Button
      variant="outline"
      className="h-auto justify-start gap-3 px-4 py-4 text-left"
      onClick={onClick}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
        <Icon />
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="font-medium">{title}</span>
        <span className="whitespace-normal text-xs font-normal text-muted-foreground">{description}</span>
      </span>
      <ArrowUpRight className="ml-auto shrink-0" />
    </Button>
  );
}

function SectionSearch({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="relative block w-full sm:max-w-xs">
      <span className="sr-only">{placeholder}</span>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="pl-9" />
    </label>
  );
}

function SimulationsSection({
  simulations,
  search,
  onSearch,
  onOpen,
  onCopy,
  onAction,
}: {
  simulations: AdminSimulationSummary[];
  search: string;
  onSearch: (value: string) => void;
  onOpen: (simulation: AdminSimulationSummary) => void;
  onCopy: (simulation: AdminSimulationSummary) => void;
  onAction: (action: AdminAction) => void;
}) {
  return (
    <Card>
      <CardHeader className="flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <CardTitle>All saved flows</CardTitle>
          <CardDescription>Open, unpublish, or remove a saved model.</CardDescription>
        </div>
        <SectionSearch value={search} onChange={onSearch} placeholder="Search flows or owners" />
      </CardHeader>
      {simulations.length === 0 ? (
        <CardContent><EmptyTable title="No matching flows" description="Try a different title, owner, or category." /></CardContent>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Flow</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Nodes / edges</TableHead>
              <TableHead>Visibility</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {simulations.map((simulation) => (
              <TableRow key={simulation.id}>
                <TableCell>
                  <div className="min-w-48">
                    <p className="truncate font-medium">{simulation.title}</p>
                    <p className="truncate font-mono text-xs text-muted-foreground">{simulation.flowchartType} · {simulation.id}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="min-w-36">
                    <p className="truncate">{simulation.ownerName || 'Unknown'}</p>
                    <p className="truncate text-xs text-muted-foreground">{simulation.ownerEmail || simulation.ownerId || 'No owner record'}</p>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs">{simulation.nodeCount} / {simulation.edgeCount}</TableCell>
                <TableCell><VisibilityBadge isPublic={simulation.isPublic} /></TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(simulation.updatedAt)}</TableCell>
                <TableCell className="text-right">
                  <RowActions label={simulation.title}>
                    <DropdownMenuItem onClick={() => onOpen(simulation)}>
                      <ExternalLink />
                      Open flow
                    </DropdownMenuItem>
                    <DropdownMenuItem disabled={!simulation.shareSlug} onClick={() => onCopy(simulation)}>
                      <Copy />
                      Copy public link
                    </DropdownMenuItem>
                    {simulation.isPublic ? (
                      <DropdownMenuItem
                        onClick={() => onAction({
                          kind: 'unpublish-simulation',
                          id: simulation.id,
                          label: simulation.title,
                        })}
                      >
                        <LockKeyhole />
                        Remove public link
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onAction({
                        kind: 'delete-simulation',
                        id: simulation.id,
                        label: simulation.title,
                      })}
                    >
                      <Trash2 />
                      Delete flow
                    </DropdownMenuItem>
                  </RowActions>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}

function VisibilityBadge({ isPublic }: { isPublic: boolean }) {
  return isPublic ? <Badge>Public</Badge> : <Badge variant="secondary">Private</Badge>;
}

function UsersSection({
  users,
  currentUserId,
  search,
  onSearch,
  onAction,
}: {
  users: AdminUserSummary[];
  currentUserId: string;
  search: string;
  onSearch: (value: string) => void;
  onAction: (action: AdminAction) => void;
}) {
  return (
    <Card>
      <CardHeader className="flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <CardTitle>People and access</CardTitle>
          <CardDescription>Admin access cannot be removed from your own account or the last admin.</CardDescription>
        </div>
        <SectionSearch value={search} onChange={onSearch} placeholder="Search users or providers" />
      </CardHeader>
      {users.length === 0 ? (
        <CardContent><EmptyTable title="No matching users" description="Try searching by name, email, or provider." /></CardContent>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Sign-in methods</TableHead>
              <TableHead>Flows</TableHead>
              <TableHead>MCP access</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Access</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => {
              const isSelf = user.id === currentUserId;
              return (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex min-w-52 items-center gap-3">
                      <Avatar className="size-9">
                        <AvatarFallback>{userInitials(user.name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {user.email || user.id} · {user.role}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex min-w-32 flex-wrap gap-1">
                      {user.linkedAccounts.length ? user.linkedAccounts.map((account) => (
                        <Badge key={account.id} variant="outline">{account.provider}</Badge>
                      )) : <span className="text-xs text-muted-foreground">Email</span>}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{user.simulationCount}</TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1 text-xs">
                      <span>{user.mcpTokenCount} tokens</span>
                      <span className="text-muted-foreground">{user.oauthConnectionCount} OAuth connections</span>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(user.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      {user.isAdmin ? <Badge>Admin</Badge> : <Badge variant="secondary">User</Badge>}
                      <RowActions label={user.name}>
                        <DropdownMenuItem
                          disabled={isSelf}
                          onClick={() => onAction({
                            kind: 'set-admin',
                            id: user.id,
                            label: user.name,
                            value: !user.isAdmin,
                          })}
                        >
                          <ShieldCheck />
                          {user.isAdmin ? 'Remove admin access' : 'Grant admin access'}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          disabled={isSelf}
                          onClick={() => onAction({ kind: 'delete-user', id: user.id, label: user.name })}
                        >
                          <Trash2 />
                          Delete user
                        </DropdownMenuItem>
                      </RowActions>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}

function AccessSection({
  tokens,
  clients,
  connections,
  search,
  onSearch,
  onAction,
}: {
  tokens: AdminMcpTokenSummary[];
  clients: AdminOAuthClientSummary[];
  connections: AdminOAuthConnectionSummary[];
  search: string;
  onSearch: (value: string) => void;
  onAction: (action: AdminAction) => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            Credentials are never returned here. This register exposes safe metadata and revocation controls only.
          </p>
        </div>
        <SectionSearch value={search} onChange={onSearch} placeholder="Search apps, owners, or tokens" />
      </div>
      <OAuthClientsTable clients={clients} onAction={onAction} />
      <McpTokensTable tokens={tokens} onAction={onAction} />
      <OAuthConnectionsTable connections={connections} onAction={onAction} />
    </div>
  );
}

function OAuthClientsTable({
  clients,
  onAction,
}: {
  clients: AdminOAuthClientSummary[];
  onAction: (action: AdminAction) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Registered OAuth clients</CardTitle>
        <CardDescription>Deleting a client also removes its pending authorizations and connections.</CardDescription>
      </CardHeader>
      {clients.length === 0 ? (
        <CardContent><EmptyTable title="No OAuth clients" description="Registered MCP clients appear here." /></CardContent>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client</TableHead>
              <TableHead>Redirect addresses</TableHead>
              <TableHead>Auth method</TableHead>
              <TableHead>Connections</TableHead>
              <TableHead>Registered</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clients.map((client) => (
              <TableRow key={client.id}>
                <TableCell>
                  <div className="min-w-40">
                    <p className="font-medium">{client.name}</p>
                    <p className="truncate font-mono text-xs text-muted-foreground">{client.id}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex min-w-44 flex-col gap-1">
                    {client.redirectUris.slice(0, 2).map((uri) => (
                      <span key={uri} className="max-w-64 truncate font-mono text-xs text-muted-foreground">{uri}</span>
                    ))}
                    {client.redirectUris.length > 2 ? (
                      <span className="text-xs text-muted-foreground">+{client.redirectUris.length - 2} more</span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell><Badge variant="outline">{client.tokenEndpointAuthMethod}</Badge></TableCell>
                <TableCell className="font-mono text-xs">{client.connectionCount}</TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(client.createdAt)}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive"
                    aria-label={`Delete ${client.name}`}
                    onClick={() => onAction({ kind: 'delete-client', id: client.id, label: client.name })}
                  >
                    <Trash2 />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}

function McpTokensTable({
  tokens,
  onAction,
}: {
  tokens: AdminMcpTokenSummary[];
  onAction: (action: AdminAction) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Bearer tokens</CardTitle>
        <CardDescription>Revoke compromised or unused user tokens.</CardDescription>
      </CardHeader>
      {tokens.length === 0 ? (
        <CardContent><EmptyTable title="No bearer tokens" description="User-created MCP tokens appear here." /></CardContent>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Token label</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Last used</TableHead>
              <TableHead>State</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tokens.map((token) => (
              <TableRow key={token.id}>
                <TableCell>
                  <div className="min-w-36">
                    <p className="font-medium">{token.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">{token.id}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="min-w-40">
                    <p>{token.userName}</p>
                    <p className="text-xs text-muted-foreground">{token.userEmail || token.userId}</p>
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(token.lastUsedAt)}</TableCell>
                <TableCell>
                  {token.revokedAt ? <Badge variant="secondary">Revoked</Badge> : <Badge>Active</Badge>}
                </TableCell>
                <TableCell className="text-right">
                  {!token.revokedAt ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onAction({ kind: 'revoke-token', id: token.id, label: token.name })}
                    >
                      Revoke
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}

function OAuthConnectionsTable({
  connections,
  onAction,
}: {
  connections: AdminOAuthConnectionSummary[];
  onAction: (action: AdminAction) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>OAuth connections</CardTitle>
        <CardDescription>Approved links between a Janut account and an MCP client.</CardDescription>
      </CardHeader>
      {connections.length === 0 ? (
        <CardContent><EmptyTable title="No OAuth connections" description="User-approved MCP connections appear here." /></CardContent>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Scope</TableHead>
              <TableHead>Expires</TableHead>
              <TableHead>State</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {connections.map((connection) => (
              <TableRow key={connection.id}>
                <TableCell>
                  <div className="min-w-36">
                    <p className="font-medium">{connection.clientName}</p>
                    <p className="font-mono text-xs text-muted-foreground">{connection.clientId}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="min-w-40">
                    <p>{connection.userName}</p>
                    <p className="text-xs text-muted-foreground">{connection.userEmail || connection.userId}</p>
                  </div>
                </TableCell>
                <TableCell className="max-w-48 truncate text-xs text-muted-foreground">{connection.scope}</TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(connection.expiresAt)}</TableCell>
                <TableCell>
                  {connection.revokedAt ? (
                    <Badge variant="secondary">Revoked</Badge>
                  ) : connection.active ? (
                    <Badge>Active</Badge>
                  ) : (
                    <Badge variant="outline">Expired</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {connection.active ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        onAction({
                          kind: 'revoke-connection',
                          id: connection.id,
                          label: connection.clientName,
                        })
                      }
                    >
                      Revoke
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}
