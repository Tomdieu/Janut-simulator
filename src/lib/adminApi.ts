import { supabase, isSupabaseConfigured } from './supabase';

/** One simulation as the admin table shows it. */
export interface AdminSimulationSummary {
  id: string;
  title: string;
  ownerId: string | null;
  ownerName: string | null;
  flowchartType: string;
  category: string | null;
  isPublic: boolean;
  shareSlug: string | null;
  nodeCount: number;
  edgeCount: number;
  createdAt: string | null;
  updatedAt: string | null;
}

/** One user as the admin table shows it. */
export interface AdminUserSummary {
  id: string;
  name: string;
  role: string;
  isAdmin: boolean;
  simulationCount: number;
  publicCount: number;
  createdAt: string | null;
}

export interface AdminData {
  simulations: AdminSimulationSummary[];
  users: AdminUserSummary[];
  totals: {
    simulations: number;
    users: number;
    publicLinks: number;
    nodes: number;
  };
}

const ACCESS_HINT =
  'Admin access is off. Run supabase/migrations/20261228120000_admin_dashboard.sql in Supabase, then set is_admin = true on your profile row.';

interface SimulationAdminRow {
  id: string;
  owner_id: string | null;
  title: string | null;
  category: string | null;
  flowchart_type: string | null;
  is_public: boolean | null;
  share_slug: string | null;
  created_at: string | null;
  updated_at: string | null;
  data: { nodes?: unknown[]; edges?: unknown[]; ownerName?: string } | null;
}

interface ProfileAdminRow {
  id: string;
  name: string | null;
  role: string | null;
  is_admin: boolean | null;
  created_at: string | null;
}

function countOf(list: unknown[] | undefined): number {
  return Array.isArray(list) ? list.length : 0;
}

/**
 * Read every simulation and every user for the admin dashboard.
 * The database returns all rows only when the caller is an admin.
 */
export async function fetchAdminData(): Promise<{ data: AdminData | null; error: string | null }> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Supabase is not configured for this build.' };
  }
  try {
    const [simsResult, profilesResult] = await Promise.all([
      supabase
        .from('simulations')
        .select(
          'id, owner_id, title, category, flowchart_type, is_public, share_slug, created_at, updated_at, data'
        )
        .order('updated_at', { ascending: false })
        .limit(500),
      supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500),
    ]);

    if (simsResult.error) {
      return { data: null, error: simsResult.error.message };
    }
    if (profilesResult.error) {
      return { data: null, error: profilesResult.error.message };
    }

    const profileRows = (profilesResult.data || []) as ProfileAdminRow[];
    const nameById = new Map<string, string>();
    for (const row of profileRows) {
      if (row.name) nameById.set(row.id, row.name);
    }

    const simulations: AdminSimulationSummary[] = ((simsResult.data || []) as SimulationAdminRow[]).map(
      (row) => {
        const ownerId = row.owner_id || null;
        const data = (row.data || {}) as SimulationAdminRow['data'];
        return {
          id: row.id,
          title: row.title || 'Untitled Flowchart',
          ownerId,
          ownerName: (ownerId && nameById.get(ownerId)) || data?.ownerName || null,
          flowchartType: row.flowchart_type || 'process',
          category: row.category || null,
          isPublic: Boolean(row.is_public),
          shareSlug: row.share_slug || null,
          nodeCount: countOf(data?.nodes),
          edgeCount: countOf(data?.edges),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        };
      }
    );

    const users: AdminUserSummary[] = profileRows.map((row) => {
      const mine = simulations.filter((sim) => sim.ownerId === row.id);
      return {
        id: row.id,
        name: row.name || 'Unnamed user',
        role: row.role || 'Workflow Designer',
        isAdmin: Boolean(row.is_admin),
        simulationCount: mine.length,
        publicCount: mine.filter((sim) => sim.isPublic).length,
        createdAt: row.created_at,
      };
    });

    return {
      data: {
        simulations,
        users,
        totals: {
          simulations: simulations.length,
          users: users.length,
          publicLinks: simulations.filter((sim) => sim.isPublic).length,
          nodes: simulations.reduce((sum, sim) => sum + sim.nodeCount, 0),
        },
      },
      error: null,
    };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Could not load the admin data.',
    };
  }
}

/** Remove the public link of any simulation. */
export async function adminUnpublishSimulation(
  simulationId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured) return { success: false, error: ACCESS_HINT };
  const { error } = await supabase
    .from('simulations')
    .update({ is_public: false, share_slug: null })
    .eq('id', simulationId);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

/** Delete any simulation. */
export async function adminDeleteSimulation(
  simulationId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured) return { success: false, error: ACCESS_HINT };
  const { error } = await supabase.from('simulations').delete().eq('id', simulationId);
  if (error) return { success: false, error: error.message };
  return { success: true };
}
