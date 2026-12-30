import { apiFetch } from './apiClient';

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
  'Admin access is off. Run the database migration, then set is_admin = true on your user row.';

/**
 * Read every simulation and every user for the admin dashboard.
 * The server returns all rows only when the caller is an admin.
 */
export async function fetchAdminData(): Promise<{ data: AdminData | null; error: string | null }> {
  try {
    const result = await apiFetch<{ data: AdminData }>('/api/admin');
    return { data: result.data, error: null };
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
  try {
    await apiFetch(`/api/admin/simulations/${encodeURIComponent(simulationId)}`, {
      method: 'PATCH',
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : ACCESS_HINT,
    };
  }
}

/** Delete any simulation. */
export async function adminDeleteSimulation(
  simulationId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await apiFetch(`/api/admin/simulations/${encodeURIComponent(simulationId)}`, {
      method: 'DELETE',
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : ACCESS_HINT,
    };
  }
}
