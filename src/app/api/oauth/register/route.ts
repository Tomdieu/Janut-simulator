import { randomBytes } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import {
  hashOAuthSecret,
  isValidRedirectUri,
  normalizeScope,
  randomOAuthToken,
} from '@/lib/mcp/oauth';

export const dynamic = 'force-dynamic';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

function registrationError(error: string, description: string) {
  return json(400, { error, error_description: description });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

/** Dynamic Client Registration (RFC 7591) used by MCP clients such as ChatGPT and Claude. */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return registrationError('invalid_client_metadata', 'The request body must be JSON.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return registrationError('invalid_client_metadata', 'The request body must be a JSON object.');
  }

  const rawRedirectUris = body.redirect_uris;
  if (!Array.isArray(rawRedirectUris) || rawRedirectUris.length === 0 || rawRedirectUris.length > 10) {
    return registrationError('invalid_redirect_uri', 'redirect_uris must be a list of 1 to 10 URLs.');
  }
  const redirectUris = rawRedirectUris.filter((uri): uri is string => typeof uri === 'string' && isValidRedirectUri(uri));
  if (redirectUris.length !== rawRedirectUris.length) {
    return registrationError(
      'invalid_redirect_uri',
      'Each redirect URI must use https, or http on localhost or 127.0.0.1. Fragments are not allowed.',
    );
  }

  const authMethod = typeof body.token_endpoint_auth_method === 'string'
    ? body.token_endpoint_auth_method
    : 'none';
  if (!['none', 'client_secret_post', 'client_secret_basic'].includes(authMethod)) {
    return registrationError(
      'invalid_client_metadata',
      'token_endpoint_auth_method must be none, client_secret_post, or client_secret_basic.',
    );
  }

  const supportedGrants = ['authorization_code', 'refresh_token'];
  const rawGrants = Array.isArray(body.grant_types) ? body.grant_types : ['authorization_code', 'refresh_token'];
  if (
    !rawGrants.every((grant) => typeof grant === 'string' && supportedGrants.includes(grant))
    || !rawGrants.includes('authorization_code')
  ) {
    return registrationError(
      'invalid_client_metadata',
      'grant_types must include authorization_code and may include refresh_token.',
    );
  }
  const grantTypes = rawGrants as string[];

  const rawResponseTypes = Array.isArray(body.response_types) ? body.response_types : ['code'];
  if (!rawResponseTypes.every((type) => type === 'code')) {
    return registrationError('invalid_client_metadata', 'response_types must be ["code"].');
  }
  const responseTypes = ['code'];

  const clientName = (typeof body.client_name === 'string' ? body.client_name.trim() : '').slice(0, 120)
    || 'MCP client';
  const scope = normalizeScope(typeof body.scope === 'string' ? body.scope : '');
  const clientId = `mcp_client_${randomBytes(16).toString('base64url')}`;
  const clientSecret = authMethod === 'none' ? null : randomOAuthToken('mcp_secret');

  try {
    await prisma.mcpOAuthClient.create({
      data: {
        id: clientId,
        name: clientName,
        secretHash: clientSecret ? hashOAuthSecret(clientSecret) : null,
        redirectUris: redirectUris as never,
        tokenEndpointAuthMethod: authMethod,
        grantTypes: grantTypes as never,
        responseTypes: responseTypes as never,
        scope,
      },
    });
  } catch (error) {
    console.error('MCP OAuth client registration failed:', error);
    return json(500, { error: 'server_error', error_description: 'Could not register the client.' });
  }

  return json(201, {
    client_id: clientId,
    client_id_issued_at: Math.floor(Date.now() / 1000),
    client_name: clientName,
    redirect_uris: redirectUris,
    grant_types: grantTypes,
    response_types: responseTypes,
    token_endpoint_auth_method: authMethod,
    scope,
    ...(clientSecret ? { client_secret: clientSecret, client_secret_expires_at: 0 } : {}),
  });
}
