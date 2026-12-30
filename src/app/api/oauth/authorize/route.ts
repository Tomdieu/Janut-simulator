import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';
import { loadAuthorizeClient } from '@/lib/mcp/authorize';
import {
  AUTH_CODE_TTL_SECONDS,
  OAUTH_ISSUER,
  hashOAuthSecret,
  isAllowedResource,
  normalizeScope,
  randomOAuthToken,
  redirectWithQuery,
} from '@/lib/mcp/oauth';

export const dynamic = 'force-dynamic';

function textError(status: number, message: string) {
  return new Response(message, {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function redirect(location: string) {
  return new Response(null, {
    status: 302,
    headers: { Location: location, 'Cache-Control': 'no-store' },
  });
}

/** Handles the Allow / Deny decision on the consent page and returns a code to the client. */
export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return textError(400, 'Invalid authorization request.');
  }
  const field = (key: string) => {
    const value = form.get(key);
    return typeof value === 'string' ? value : '';
  };

  const clientId = field('client_id');
  const redirectUri = field('redirect_uri');
  const state = field('state');
  const client = await loadAuthorizeClient(clientId, redirectUri);
  if (!client) {
    return textError(400, 'Invalid authorization request. The client or redirect URI is unknown.');
  }

  const sendError = (error: string, description: string) =>
    redirect(redirectWithQuery(redirectUri, { error, error_description: description, state }));

  const responseType = field('response_type') || 'code';
  if (responseType !== 'code') {
    return sendError('unsupported_response_type', 'Only response_type=code is supported.');
  }
  const codeChallenge = field('code_challenge');
  const codeChallengeMethod = field('code_challenge_method') || 'S256';
  if (!codeChallenge || codeChallengeMethod !== 'S256') {
    return sendError('invalid_request', 'A PKCE S256 code_challenge is required.');
  }
  const resource = field('resource');
  if (!isAllowedResource(resource)) {
    return sendError('invalid_target', 'The resource does not match this MCP server.');
  }

  const user = await getSessionUser();
  if (!user) {
    // Session expired between page load and submit. Send the browser back to sign in.
    const query = new URLSearchParams();
    for (const key of [
      'response_type', 'client_id', 'redirect_uri', 'scope', 'state',
      'code_challenge', 'code_challenge_method', 'resource',
    ]) {
      const value = field(key);
      if (value) query.set(key, value);
    }
    return redirect(`/oauth/authorize?${query.toString()}`);
  }

  if (field('decision') !== 'allow') {
    return sendError('access_denied', 'The user denied the request.');
  }

  const code = randomOAuthToken('jac');
  try {
    await prisma.mcpOAuthCode.create({
      data: {
        codeHash: hashOAuthSecret(code),
        clientId: client.id,
        userId: user.id,
        redirectUri,
        scope: normalizeScope(field('scope') || client.scope),
        codeChallenge,
        codeChallengeMethod,
        resource: resource || null,
        expiresAt: new Date(Date.now() + AUTH_CODE_TTL_SECONDS * 1000),
      },
    });
  } catch (error) {
    console.error('Could not create MCP OAuth code:', error);
    return sendError('server_error', 'Could not create an authorization code.');
  }

  return redirect(redirectWithQuery(redirectUri, { code, state, iss: OAUTH_ISSUER }));
}
