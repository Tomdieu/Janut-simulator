import { env } from 'node:process';
import { createClerkClient } from '@clerk/backend';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { MCP_RESOURCE_URL } from './oauth.js';

let adminClient: SupabaseClient | null = null;
let clerkClient: ReturnType<typeof createClerkClient> | null = null;

export function getMcpAdminClient(): SupabaseClient {
  if (adminClient) return adminClient;

  const url = env.SUPABASE_URL;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error('MCP requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  }

  adminClient = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return adminClient;
}

function getClerkClient() {
  if (clerkClient) return clerkClient;
  const secretKey = env.CLERK_SECRET_KEY;
  const publishableKey = env.CLERK_PUBLISHABLE_KEY || env.VITE_CLERK_PUBLISHABLE_KEY;
  if (!secretKey || !publishableKey) {
    throw new Error(
      'MCP OAuth requires CLERK_SECRET_KEY and CLERK_PUBLISHABLE_KEY or VITE_CLERK_PUBLISHABLE_KEY.',
    );
  }

  clerkClient = createClerkClient({
    secretKey,
    publishableKey,
    telemetry: { disabled: true },
  });
  return clerkClient;
}

export async function authenticateMcpOAuthToken(token: string): Promise<string | null> {
  const request = new Request(MCP_RESOURCE_URL, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await getClerkClient().authenticateRequest(request, {
    acceptsToken: 'oauth_token',
    audience: MCP_RESOURCE_URL,
  });
  if (!result.isAuthenticated) return null;

  const auth = result.toAuth();
  return auth.userId;
}
