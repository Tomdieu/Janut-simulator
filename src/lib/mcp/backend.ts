import { createHash, randomBytes } from 'node:crypto';
import { env } from 'node:process';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { verifyToken } from '@clerk/backend';

let adminClient: SupabaseClient | null = null;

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

export function hashMcpToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function createMcpToken(): string {
  return `janut_mcp_${randomBytes(32).toString('base64url')}`;
}

function getAuthorizedParties(): string[] | undefined {
  const configured = env.CLERK_AUTHORIZED_PARTIES
    ?.split(',')
    .map((party) => party.trim())
    .filter(Boolean);
  if (configured?.length) return configured;
  if (!env.SITE_URL) return undefined;
  return [new URL(env.SITE_URL).origin, 'http://localhost:3000'];
}

export async function verifyClerkSession(token: string): Promise<string | null> {
  const secretKey = env.CLERK_SECRET_KEY;
  if (!secretKey) {
    throw new Error('MCP token management requires CLERK_SECRET_KEY.');
  }

  try {
    const claims = await verifyToken(token, {
      secretKey,
      authorizedParties: getAuthorizedParties(),
    });
    return typeof claims.sub === 'string' ? claims.sub : null;
  } catch {
    return null;
  }
}

export async function authenticateMcpToken(token: string): Promise<string | null> {
  const { data, error } = await getMcpAdminClient()
    .from('mcp_api_tokens')
    .select('id, user_id')
    .eq('token_hash', hashMcpToken(token))
    .is('revoked_at', null)
    .maybeSingle();

  if (error) throw new Error(`Could not verify MCP token: ${error.message}`);
  if (!data) return null;

  const { error: updateError } = await getMcpAdminClient()
    .from('mcp_api_tokens')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', data.id);

  if (updateError) throw new Error(`Could not update MCP token activity: ${updateError.message}`);
  return data.user_id;
}
