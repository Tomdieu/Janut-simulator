import { prisma } from '@/lib/prisma';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  hashOAuthSecret,
  isAllowedResource,
  normalizeScope,
  randomOAuthToken,
  verifyPkceS256,
} from '@/lib/mcp/oauth';

export const dynamic = 'force-dynamic';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function json(status: number, body: unknown, extraHeaders?: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      Pragma: 'no-cache',
      ...CORS_HEADERS,
      ...(extraHeaders || {}),
    },
  });
}

function oauthError(status: number, error: string, description: string) {
  return json(status, { error, error_description: description });
}

function basicCredentials(request: Request): { clientId: string; clientSecret: string } | null {
  const header = request.headers.get('authorization');
  if (!header) return null;
  const match = /^Basic\s+(.+)$/i.exec(header);
  if (!match) return null;
  try {
    const decoded = Buffer.from(match[1], 'base64').toString('utf8');
    const index = decoded.indexOf(':');
    if (index < 0) return null;
    const decode = (value: string) => decodeURIComponent(value.replace(/\+/g, ' '));
    return { clientId: decode(decoded.slice(0, index)), clientSecret: decode(decoded.slice(index + 1)) };
  } catch {
    return null;
  }
}

async function verifyClient(
  request: Request,
  form: URLSearchParams,
): Promise<
  | { ok: true; clientId: string; grantTypes: string[] }
  | { ok: false; response: Response }
> {
  const basic = basicCredentials(request);
  const clientId = basic?.clientId || form.get('client_id') || '';
  const clientSecret = basic?.clientSecret || form.get('client_secret') || '';
  if (!clientId) return { ok: false, response: oauthError(401, 'invalid_client', 'client_id is required.') };

  const client = await prisma.mcpOAuthClient.findUnique({ where: { id: clientId } });
  if (!client) return { ok: false, response: oauthError(401, 'invalid_client', 'Unknown client_id.') };

  if (client.tokenEndpointAuthMethod !== 'none') {
    if (!clientSecret || !client.secretHash || hashOAuthSecret(clientSecret) !== client.secretHash) {
      return { ok: false, response: oauthError(401, 'invalid_client', 'Invalid client credentials.') };
    }
  }
  return { ok: true, clientId: client.id, grantTypes: (client.grantTypes as string[]) || [] };
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

/** OAuth token endpoint: authorization_code with PKCE, plus refresh_token rotation. */
export async function POST(request: Request) {
  let form: URLSearchParams;
  try {
    form = new URLSearchParams(await request.text());
  } catch {
    return oauthError(400, 'invalid_request', 'The request body must be form encoded.');
  }

  const grantType = form.get('grant_type') || '';
  if (grantType !== 'authorization_code' && grantType !== 'refresh_token') {
    return oauthError(400, 'unsupported_grant_type', 'Use authorization_code or refresh_token.');
  }

  try {
    const client = await verifyClient(request, form);
    if (!client.ok) return client.response;
    if (!client.grantTypes.includes(grantType)) {
      return oauthError(400, 'unauthorized_client', 'This client cannot use that grant type.');
    }

    if (grantType === 'authorization_code') {
      const code = form.get('code') || '';
      const redirectUri = form.get('redirect_uri') || '';
      const codeVerifier = form.get('code_verifier') || '';
      const resource = form.get('resource') || undefined;
      if (!code || !redirectUri || !codeVerifier) {
        return oauthError(400, 'invalid_request', 'code, redirect_uri, and code_verifier are required.');
      }
      if (!isAllowedResource(resource)) {
        return oauthError(400, 'invalid_target', 'The resource does not match this MCP server.');
      }

      const record = await prisma.mcpOAuthCode.findUnique({
        where: { codeHash: hashOAuthSecret(code) },
      });
      if (
        !record
        || record.clientId !== client.clientId
        || record.redirectUri !== redirectUri
        || record.usedAt
        || record.expiresAt.getTime() <= Date.now()
      ) {
        return oauthError(400, 'invalid_grant', 'The authorization code is invalid or expired.');
      }
      if (record.codeChallengeMethod !== 'S256' || !verifyPkceS256(codeVerifier, record.codeChallenge)) {
        return oauthError(400, 'invalid_grant', 'PKCE verification failed.');
      }
      if (resource && record.resource && resource !== record.resource) {
        return oauthError(400, 'invalid_target', 'The resource does not match the authorization request.');
      }

      const consumed = await prisma.mcpOAuthCode.updateMany({
        where: { id: record.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      if (consumed.count === 0) {
        return oauthError(400, 'invalid_grant', 'The authorization code was already used.');
      }

      return issueTokens({
        clientId: client.clientId,
        userId: record.userId,
        scope: record.scope,
        resource: resource || record.resource || undefined,
        allowRefresh: client.grantTypes.includes('refresh_token'),
      });
    }

    // Refresh token grant: rotate the pair and revoke the old row.
    const refreshToken = form.get('refresh_token') || '';
    if (!refreshToken) {
      return oauthError(400, 'invalid_request', 'refresh_token is required.');
    }
    const record = await prisma.mcpOAuthToken.findUnique({
      where: { refreshTokenHash: hashOAuthSecret(refreshToken) },
    });
    if (
      !record
      || record.clientId !== client.clientId
      || record.revokedAt
      || !record.refreshExpiresAt
      || record.refreshExpiresAt.getTime() <= Date.now()
    ) {
      return oauthError(400, 'invalid_grant', 'The refresh token is invalid or expired.');
    }
    const requestedScope = form.get('scope');
    const scope = requestedScope ? normalizeScope(requestedScope) : record.scope;

    const revoked = await prisma.mcpOAuthToken.updateMany({
      where: { id: record.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (revoked.count === 0) {
      return oauthError(400, 'invalid_grant', 'The refresh token was already used.');
    }

    return issueTokens({
      clientId: client.clientId,
      userId: record.userId,
      scope,
      resource: record.resource || undefined,
      allowRefresh: client.grantTypes.includes('refresh_token'),
    });
  } catch (error) {
    console.error('MCP OAuth token request failed:', error);
    return oauthError(500, 'server_error', 'Could not issue an access token.');
  }
}

async function issueTokens(options: {
  clientId: string;
  userId: string;
  scope: string;
  resource?: string;
  allowRefresh: boolean;
}) {
  const accessToken = randomOAuthToken('jat');
  const refreshToken = options.allowRefresh ? randomOAuthToken('jrt') : null;
  const now = Date.now();

  await prisma.mcpOAuthToken.create({
    data: {
      accessTokenHash: hashOAuthSecret(accessToken),
      refreshTokenHash: refreshToken ? hashOAuthSecret(refreshToken) : null,
      clientId: options.clientId,
      userId: options.userId,
      scope: options.scope,
      resource: options.resource || null,
      accessExpiresAt: new Date(now + ACCESS_TOKEN_TTL_SECONDS * 1000),
      refreshExpiresAt: refreshToken ? new Date(now + REFRESH_TOKEN_TTL_SECONDS * 1000) : null,
    },
  });

  return json(200, {
    access_token: accessToken,
    token_type: 'Bearer',
    expires_in: ACCESS_TOKEN_TTL_SECONDS,
    scope: options.scope,
    ...(refreshToken ? { refresh_token: refreshToken } : {}),
  });
}
