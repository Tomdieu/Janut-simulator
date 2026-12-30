'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';
import { useAuthStore } from '../../store/useAuthStore';
import {
  adminDeleteSimulation,
  adminUnpublishSimulation,
  fetchAdminData,
  type AdminData,
  type AdminSimulationSummary,
  type AdminUserSummary,
} from '../../lib/adminApi';
import posthog, { isPostHogConfigured } from '../../lib/posthog';

interface AdminPageProps {
  onOpenAuthModal: (mode?: 'signin' | 'signup') => void;
}

type AdminTab = 'simulations' | 'users';

function formatDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="ds-card p-4">
      <p className="text-[11px] text-faint">{label}</p>
      <p className="text-[22px] font-semibold font-mono tracking-[-0.02em] mt-1">{value}</p>
    </div>
  );
}

export const AdminPage: React.FC<AdminPageProps> = ({ onOpenAuthModal }) => {
  const { currentUser, isAuthenticated } = useAuthStore();
  const isAdmin = Boolean(currentUser?.isAdmin);
  const router = useRouter();

  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>('simulations');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (message: string) => {
    setNotice(message);
    setTimeout(() => setNotice((prev) => (prev === message ? null : prev)), 3500);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchAdminData();
    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setData(result.data);
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !currentUser || !isAdmin) return;
    void load();
    if (isPostHogConfigured) posthog.capture('admin_dashboard_opened');
  }, [isAuthenticated, currentUser, isAdmin, load]);

  const filteredSimulations = useMemo(() => {
    const list = data?.simulations ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((sim) =>
      [sim.title, sim.ownerName, sim.ownerId, sim.category, sim.shareSlug]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    );
  }, [data, query]);

  const filteredUsers = useMemo(() => {
    const list = data?.users ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((user) =>
      [user.name, user.id, user.role].filter(Boolean).some((value) =>
        String(value).toLowerCase().includes(q)
      )
    );
  }, [data, query]);

  const handleCopyPublicLink = (sim: AdminSimulationSummary) => {
    if (!sim.shareSlug) return;
    const url = `${window.location.origin}/simulator?share=${sim.shareSlug}`;
    void navigator.clipboard.writeText(url);
    showNotice('Public link copied.');
  };

  const handleUnpublish = async (sim: AdminSimulationSummary) => {
    setBusyId(sim.id);
    const result = await adminUnpublishSimulation(sim.id);
    setBusyId(null);
    if (!result.success) {
      setError(result.error || 'Could not remove the public link.');
      return;
    }
    setData((prev) =>
      prev
        ? {
            ...prev,
            simulations: prev.simulations.map((item) =>
              item.id === sim.id ? { ...item, isPublic: false, shareSlug: null } : item
            ),
            totals: { ...prev.totals, publicLinks: Math.max(0, prev.totals.publicLinks - 1) },
          }
        : prev
    );
    showNotice(`Public link removed from “${sim.title}”.`);
    if (isPostHogConfigured) posthog.capture('admin_simulation_unpublished', { scene_id: sim.id });
  };

  const handleDelete = async (sim: AdminSimulationSummary) => {
    setBusyId(sim.id);
    const result = await adminDeleteSimulation(sim.id);
    setBusyId(null);
    setConfirmDeleteId(null);
    if (!result.success) {
      setError(result.error || 'Could not delete this simulation.');
      return;
    }
    setData((prev) =>
      prev
        ? {
            ...prev,
            simulations: prev.simulations.filter((item) => item.id !== sim.id),
            users: prev.users.map((user) =>
              user.id === sim.ownerId
                ? {
                    ...user,
                    simulationCount: Math.max(0, user.simulationCount - 1),
                    publicCount: Math.max(0, user.publicCount - (sim.isPublic ? 1 : 0)),
                  }
                : user
            ),
            totals: {
              ...prev.totals,
              simulations: Math.max(0, prev.totals.simulations - 1),
              nodes: Math.max(0, prev.totals.nodes - sim.nodeCount),
              publicLinks: Math.max(0, prev.totals.publicLinks - (sim.isPublic ? 1 : 0)),
            },
          }
        : prev
    );
    showNotice(`Deleted “${sim.title}”.`);
    if (isPostHogConfigured) posthog.capture('admin_simulation_deleted', { scene_id: sim.id });
  };

  const header = (
    <SiteHeader active="admin" onOpenAuthModal={onOpenAuthModal} />
  );

  if (!isAuthenticated || !currentUser) {
    return (
      <div className="min-h-screen bg-panel text-ink flex flex-col font-sans">
        {header}
        <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
          <div className="ds-card border-dashed py-20 px-6 text-center max-w-xl mx-auto">
            <Lock className="w-6 h-6 text-faint mx-auto mb-4" />
            <h1 className="text-[20px] font-semibold tracking-[-0.02em]">Admin dashboard</h1>
            <p className="text-[13.5px] text-muted max-w-[46ch] mx-auto mt-2 leading-relaxed">
              Sign in with an admin account to see every user and every simulation.
            </p>
            <div className="flex items-center justify-center gap-2 mt-6">
              <button onClick={() => onOpenAuthModal('signin')} className="ds-btn">
                Sign in
              </button>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-panel text-ink flex flex-col font-sans">
        {header}
        <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
          <div className="ds-card border-dashed py-20 px-6 text-center max-w-xl mx-auto">
            <ShieldAlert className="w-6 h-6 text-faint mx-auto mb-4" />
            <h1 className="text-[20px] font-semibold tracking-[-0.02em]">No admin access</h1>
            <p className="text-[13.5px] text-muted max-w-[48ch] mx-auto mt-2 leading-relaxed">
              You are signed in as {currentUser.email || currentUser.name}. This page is for admins
              only. Ask an admin to turn on the admin flag on your profile.
            </p>
            <div className="flex items-center justify-center gap-2 mt-6">
              <button onClick={() => router.push('/dashboard')} className="ds-btn">
                Go to my dashboard
              </button>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const totals = data?.totals;

  return (
    <div className="min-h-screen bg-panel text-ink flex flex-col font-sans relative">
      {header}

      {notice && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 h-9 px-3 bg-ink text-white rounded-md shadow-lg text-[13px] max-w-[calc(100vw-32px)]">
          <span className="truncate">{notice}</span>
        </div>
      )}

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="ds-eyebrow mb-2 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </p>
            <h1 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] leading-tight">
              Admin dashboard
            </h1>
            <p className="text-[14px] text-muted mt-2 max-w-[56ch] leading-relaxed">
              Every user and every saved simulation. Open a model, copy its public link, or remove
              it.
            </p>
          </div>
          <button onClick={() => void load()} disabled={loading} className="ds-btn self-start sm:self-auto disabled:opacity-60">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            <span>{loading ? 'Loading…' : 'Refresh'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          <StatCard label="Simulations" value={totals ? totals.simulations : '—'} />
          <StatCard label="Users" value={totals ? totals.users : '—'} />
          <StatCard label="Public links" value={totals ? totals.publicLinks : '—'} />
          <StatCard label="Total nodes" value={totals ? totals.nodes : '—'} />
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-md bg-danger-soft border border-[#f2c2be] text-danger text-[12px] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="ds-tabs">
            <button
              className="ds-tab"
              data-active={tab === 'simulations'}
              onClick={() => setTab('simulations')}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Simulations</span>
            </button>
            <button className="ds-tab" data-active={tab === 'users'} onClick={() => setTab('users')}>
              <Users className="w-3.5 h-3.5" />
              <span>Users</span>
            </button>
          </div>

          <div className="relative sm:w-72">
            <Search className="w-3.5 h-3.5 text-faint absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={tab === 'simulations' ? 'Search title or owner' : 'Search name or id'}
              className="ds-input pl-8"
            />
          </div>
        </div>

        {loading && !data ? (
          <div className="ds-card border-dashed py-16 px-6 text-center text-[13.5px] text-muted">
            Loading admin data…
          </div>
        ) : tab === 'simulations' ? (
          <SimulationsTable
            simulations={filteredSimulations}
            busyId={busyId}
            confirmDeleteId={confirmDeleteId}
            onConfirmDelete={setConfirmDeleteId}
            onOpen={(sim) => router.push(`/simulator/${encodeURIComponent(sim.id)}`)}
            onCopyLink={handleCopyPublicLink}
            onUnpublish={handleUnpublish}
            onDelete={handleDelete}
          />
        ) : (
          <UsersTable users={filteredUsers} />
        )}
      </main>
      <SiteFooter />
    </div>
  );
};

interface SimulationsTableProps {
  simulations: AdminSimulationSummary[];
  busyId: string | null;
  confirmDeleteId: string | null;
  onConfirmDelete: (id: string | null) => void;
  onOpen: (sim: AdminSimulationSummary) => void;
  onCopyLink: (sim: AdminSimulationSummary) => void;
  onUnpublish: (sim: AdminSimulationSummary) => void;
  onDelete: (sim: AdminSimulationSummary) => void;
}

const SimulationsTable: React.FC<SimulationsTableProps> = ({
  simulations,
  busyId,
  confirmDeleteId,
  onConfirmDelete,
  onOpen,
  onCopyLink,
  onUnpublish,
  onDelete,
}) => {
  if (simulations.length === 0) {
    return (
      <div className="ds-card border-dashed py-16 px-6 text-center text-[13.5px] text-muted">
        No simulations match this search.
      </div>
    );
  }

  return (
    <div className="ds-card overflow-x-auto">
      <table className="w-full text-[13px] min-w-[760px]">
        <thead>
          <tr className="text-left text-[11px] text-faint border-b border-line">
            <th className="px-4 py-2.5 font-medium">Simulation</th>
            <th className="px-4 py-2.5 font-medium">Owner</th>
            <th className="px-4 py-2.5 font-medium">Nodes</th>
            <th className="px-4 py-2.5 font-medium">Updated</th>
            <th className="px-4 py-2.5 font-medium">Link</th>
            <th className="px-4 py-2.5 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {simulations.map((sim) => {
            const busy = busyId === sim.id;
            const confirming = confirmDeleteId === sim.id;
            return (
              <tr key={sim.id} className="border-b border-line last:border-b-0">
                <td className="px-4 py-3 max-w-[280px]">
                  <p className="font-medium truncate">{sim.title}</p>
                  <p className="text-[11.5px] text-faint font-mono truncate mt-0.5">
                    {sim.flowchartType} · {sim.id}
                  </p>
                </td>
                <td className="px-4 py-3 max-w-[180px]">
                  <p className="truncate">{sim.ownerName || 'Unknown'}</p>
                  {sim.ownerId && (
                    <p className="text-[11.5px] text-faint font-mono truncate mt-0.5">{sim.ownerId}</p>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-[12px] text-muted">
                  {sim.nodeCount} / {sim.edgeCount}
                </td>
                <td className="px-4 py-3 text-muted whitespace-nowrap">{formatDate(sim.updatedAt)}</td>
                <td className="px-4 py-3">
                  {sim.isPublic && sim.shareSlug ? (
                    <span className="ds-badge ds-badge-ok">Public</span>
                  ) : (
                    <span className="ds-badge">Private</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => onOpen(sim)}
                      title="Open simulation"
                      className="ds-icon-btn"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onCopyLink(sim)}
                      disabled={!sim.shareSlug}
                      title="Copy public link"
                      className="ds-icon-btn disabled:opacity-40"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onUnpublish(sim)}
                      disabled={!sim.isPublic || busy}
                      title="Make private"
                      className="ds-icon-btn disabled:opacity-40"
                    >
                      {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                    </button>
                    {confirming ? (
                      <div className="flex items-center gap-1">
                        <button onClick={() => onConfirmDelete(null)} className="ds-btn ds-btn-sm">
                          Cancel
                        </button>
                        <button
                          onClick={() => onDelete(sim)}
                          disabled={busy}
                          className="ds-btn ds-btn-sm ds-btn-primary bg-danger border-transparent hover:bg-danger/90"
                        >
                          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          <span>Delete</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => onConfirmDelete(sim.id)}
                        title="Delete simulation"
                        className="ds-icon-btn hover:text-danger"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const UsersTable: React.FC<{ users: AdminUserSummary[] }> = ({ users }) => {
  if (users.length === 0) {
    return (
      <div className="ds-card border-dashed py-16 px-6 text-center text-[13.5px] text-muted">
        No users match this search.
      </div>
    );
  }

  return (
    <div className="ds-card overflow-x-auto">
      <table className="w-full text-[13px] min-w-[640px]">
        <thead>
          <tr className="text-left text-[11px] text-faint border-b border-line">
            <th className="px-4 py-2.5 font-medium">User</th>
            <th className="px-4 py-2.5 font-medium">Role</th>
            <th className="px-4 py-2.5 font-medium">Simulations</th>
            <th className="px-4 py-2.5 font-medium">Public links</th>
            <th className="px-4 py-2.5 font-medium">Joined</th>
            <th className="px-4 py-2.5 font-medium text-right">Access</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-b border-line last:border-b-0">
              <td className="px-4 py-3 max-w-[260px]">
                <p className="font-medium truncate">{user.name}</p>
                <p className="text-[11.5px] text-faint font-mono truncate mt-0.5">{user.id}</p>
              </td>
              <td className="px-4 py-3 text-muted truncate max-w-[140px]">{user.role}</td>
              <td className="px-4 py-3 font-mono text-[12px] text-muted">{user.simulationCount}</td>
              <td className="px-4 py-3 font-mono text-[12px] text-muted">{user.publicCount}</td>
              <td className="px-4 py-3 text-muted whitespace-nowrap">{formatDate(user.createdAt)}</td>
              <td className="px-4 py-3 text-right">
                {user.isAdmin ? (
                  <span className="ds-badge ds-badge-accent">Admin</span>
                ) : (
                  <span className="ds-badge">User</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
