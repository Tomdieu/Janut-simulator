import type { IncomingMessage, ServerResponse } from 'node:http';
import { createMcpToken, getMcpAdminClient, hashMcpToken, verifyClerkSession } from '../../src/lib/mcp/backend.js';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface TokenRequestBody {
  name?: unknown;
  id?: unknown;
}

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(body));
}

function getBody(body: unknown): TokenRequestBody {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as TokenRequestBody;
    } catch {
      return {};
    }
  }
  if (typeof body === 'object' && body !== null && !Array.isArray(body)) {
    return body as TokenRequestBody;
  }
  return {};
}

export default async function handler(request: VercelRequest, response: ServerResponse) {
  response.setHeader('Cache-Control', 'no-store');
  const authorization = request.headers.authorization;
  const clerkToken = typeof authorization === 'string' && authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length).trim()
    : '';
  if (!clerkToken) {
    sendJson(response, 401, { error: 'Sign in is required to manage MCP access tokens.' });
    return;
  }

  let userId: string | null;
  try {
    userId = await verifyClerkSession(clerkToken);
  } catch (error) {
    console.error('MCP token management is not configured:', error);
    sendJson(response, 500, { error: 'MCP token management is not configured on the server.' });
    return;
  }
  if (!userId) {
    sendJson(response, 401, { error: 'The Clerk session token is invalid or expired.' });
    return;
  }

  try {
    const supabase = getMcpAdminClient();
    if (request.method === 'GET') {
      const { data, error } = await supabase
        .from('mcp_api_tokens')
        .select('id, name, created_at, last_used_at, revoked_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      sendJson(response, 200, { tokens: data || [] });
      return;
    }

    if (request.method === 'POST') {
      const { data: activeTokens, error: countError } = await supabase
        .from('mcp_api_tokens')
        .select('id')
        .eq('user_id', userId)
        .is('revoked_at', null);
      if (countError) throw countError;
      if ((activeTokens || []).length >= 10) {
        sendJson(response, 409, { error: 'Revoke an existing token before creating another.' });
        return;
      }

      const nameValue = getBody(request.body).name;
      const name = typeof nameValue === 'string' ? nameValue.trim().slice(0, 80) : '';
      if (!name) {
        sendJson(response, 400, { error: 'A token name is required.' });
        return;
      }

      const token = createMcpToken();
      const { data, error } = await supabase
        .from('mcp_api_tokens')
        .insert({ user_id: userId, name, token_hash: hashMcpToken(token) })
        .select('id, name, created_at')
        .single();
      if (error) throw error;
      sendJson(response, 201, { token, tokenRecord: data });
      return;
    }

    if (request.method === 'DELETE') {
      const idValue = getBody(request.body).id;
      if (typeof idValue !== 'string' || !idValue) {
        sendJson(response, 400, { error: 'A token id is required.' });
        return;
      }
      const { data, error } = await supabase
        .from('mcp_api_tokens')
        .update({ revoked_at: new Date().toISOString() })
        .eq('id', idValue)
        .eq('user_id', userId)
        .is('revoked_at', null)
        .select('id')
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        sendJson(response, 404, { error: 'Active token not found.' });
        return;
      }
      sendJson(response, 200, { success: true });
      return;
    }

    response.setHeader('Allow', 'GET, POST, DELETE');
    sendJson(response, 405, { error: 'Method not allowed.' });
  } catch (error) {
    console.error('MCP token management request failed:', error);
    sendJson(response, 500, { error: 'Could not manage MCP access tokens.' });
  }
}
