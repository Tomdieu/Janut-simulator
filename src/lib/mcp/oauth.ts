import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const MCP_SITE_URL = (process.env.SITE_URL?.trim() || 'https://janut.vercel.app').replace(/\/+$/, '');

export const OAUTH_ISSUER = MCP_SITE_URL;
export const MCP_RESOURCE_URL = `${MCP_SITE_URL}/api/mcp`;
export const OAUTH_PROTECTED_RESOURCE_METADATA_URL = `${MCP_SITE_URL}/.well-known/oauth-protected-resource`;
export const OAUTH_AUTHORIZE_URL = `${MCP_SITE_URL}/oauth/authorize`;
export const OAUTH_TOKEN_URL = `${MCP_SITE_URL}/api/oauth/token`;
export const OAUTH_REGISTRATION_URL = `${MCP_SITE_URL}/api/oauth/register`;

export const OAUTH_SCOPES = ['mcp'];
export const AUTH_CODE_TTL_SECONDS = 10 * 60;
export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

export function getMcpAuthChallenge(error?: 'invalid_token'): string {
  const parameters = [
    'Bearer realm="janut-simulator"',
    `resource_metadata="${OAUTH_PROTECTED_RESOURCE_METADATA_URL}"`,
    `scope="${OAUTH_SCOPES.join(' ')}"`,
  ];
  if (error) parameters.push(`error="${error}"`);
  return parameters.join(', ');
}

/** RFC 9728 metadata that tells MCP clients where to sign in. */
export function protectedResourceMetadata() {
  return {
    resource: MCP_RESOURCE_URL,
    resource_name: 'Janut Simulator MCP',
    authorization_servers: [OAUTH_ISSUER],
    bearer_methods_supported: ['header'],
    scopes_supported: OAUTH_SCOPES,
  };
}

/** RFC 8414 metadata for the Janut OAuth server used by the MCP endpoint. */
export function authorizationServerMetadata() {
  return {
    issuer: OAUTH_ISSUER,
    authorization_endpoint: OAUTH_AUTHORIZE_URL,
    token_endpoint: OAUTH_TOKEN_URL,
    registration_endpoint: OAUTH_REGISTRATION_URL,
    response_types_supported: ['code'],
    response_modes_supported: ['query'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    token_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
    code_challenge_methods_supported: ['S256'],
    scopes_supported: OAUTH_SCOPES,
    service_documentation: `${MCP_SITE_URL}/mcp`,
  };
}

export function hashOAuthSecret(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function randomOAuthToken(prefix: string): string {
  return `${prefix}_${randomBytes(32).toString('base64url')}`;
}

/** PKCE check for the S256 method required by the MCP authorization spec. */
export function verifyPkceS256(codeVerifier: string, codeChallenge: string): boolean {
  if (!codeVerifier || !codeChallenge) return false;
  const computed = createHash('sha256').update(codeVerifier).digest('base64url');
  const expected = Buffer.from(codeChallenge);
  const actual = Buffer.from(computed);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function normalizeScope(scope: string | null | undefined): string {
  const requested = (scope || '').split(/\s+/).filter(Boolean);
  const allowed = requested.filter((item) => OAUTH_SCOPES.includes(item));
  return (allowed.length > 0 ? allowed : OAUTH_SCOPES).join(' ');
}

export function isValidRedirectUri(uri: string): boolean {
  try {
    const parsed = new URL(uri);
    if (parsed.hash) return false;
    if (parsed.protocol === 'https:') return true;
    if (parsed.protocol !== 'http:') return false;
    return ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
  } catch {
    return false;
  }
}

export function redirectWithQuery(uri: string, params: Record<string, string | undefined>): string {
  const url = new URL(uri);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') url.searchParams.set(key, value);
  }
  return url.toString();
}

export function isAllowedResource(resource: string | null | undefined): boolean {
  if (!resource) return true;
  return resource === MCP_RESOURCE_URL || resource === OAUTH_ISSUER;
}
