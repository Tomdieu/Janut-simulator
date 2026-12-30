import { apiFetch } from './apiClient';

/** One simulation as the admin table shows it. */
export interface AdminSimulationSummary {
  id: string;
  title: string;
  ownerId: string | null;
  ownerName: string | null;
  ownerEmail: string | null;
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
  email: string | null;
  role: string;
  isAdmin: boolean;
  simulationCount: number;
  publicCount: number;
  mcpTokenCount: number;
  oauthConnectionCount: number;
  linkedAccounts: Array<{ id: string; provider: string }>;
  createdAt: string | null;
}

export interface AdminMcpTokenSummary {
  id: string;
  name: string;
  userId: string;
  userName: string;
  userEmail: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export interface AdminOAuthClientSummary {
  id: string;
  name: string;
  redirectUris: string[];
  tokenEndpointAuthMethod: string;
  scope: string | null;
  createdAt: string;
  authorizationCount: number;
  connectionCount: number;
}

export interface AdminOAuthConnectionSummary {
  id: string;
  clientName: string;
  clientId: string;
  userId: string;
  userName: string;
  userEmail: string | null;
  scope: string;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string;
  revokedAt: string | null;
  active: boolean;
}

export interface AdminData {
  simulations: AdminSimulationSummary[];
  users: AdminUserSummary[];
  mcpTokens: AdminMcpTokenSummary[];
  oauthClients: AdminOAuthClientSummary[];
  oauthConnections: AdminOAuthConnectionSummary[];
  totals: {
    simulations: number;
    users: number;
    publicLinks: number;
    nodes: number;
    linkedAccounts: number;
    mcpTokens: number;
    activeMcpTokens: number;
    oauthClients: number;
    activeOAuthConnections: number;
  };
}

const ACCESS_HINT =
  'Admin access is off. Run the database migration, then set is_admin = true on your user row.';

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

export async function adminUpdateUser(
  userId: string,
  isAdmin: boolean
): Promise<{ success: boolean; error?: string }> {
  try {
    await apiFetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ isAdmin }),
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : ACCESS_HINT,
    };
  }
}

export async function adminDeleteUser(
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await apiFetch(`/api/admin/users/${encodeURIComponent(userId)}`, { method: 'DELETE' });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : ACCESS_HINT,
    };
  }
}

export async function adminRevokeMcpToken(
  tokenId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await apiFetch(`/api/admin/mcp-tokens/${encodeURIComponent(tokenId)}`, { method: 'DELETE' });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : ACCESS_HINT,
    };
  }
}

export async function adminRevokeOAuthConnection(
  connectionId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await apiFetch(`/api/admin/oauth-connections/${encodeURIComponent(connectionId)}`, {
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

export async function adminDeleteOAuthClient(
  clientId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await apiFetch(`/api/admin/oauth-clients/${encodeURIComponent(clientId)}`, {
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
