import { Buffer } from 'node:buffer';

export const MCP_RESOURCE_URL = 'https://janut-simulator.vercel.app/api/mcp';
export const MCP_PROTECTED_RESOURCE_METADATA_URL =
  'https://janut-simulator.vercel.app/.well-known/oauth-protected-resource/api/mcp';
export const MCP_OAUTH_SCOPE = 'openid';

export function getMcpOAuthChallenge(error?: 'invalid_token'): string {
  const parameters = [
    `resource_metadata="${MCP_PROTECTED_RESOURCE_METADATA_URL}"`,
    `scope="${MCP_OAUTH_SCOPE}"`,
  ];
  if (error) parameters.push(`error="${error}"`);
  return `Bearer ${parameters.join(', ')}`;
}

export function getClerkAuthorizationServer(publishableKey: string): string {
  const prefix = publishableKey.startsWith('pk_test_')
    ? 'pk_test_'
    : publishableKey.startsWith('pk_live_')
      ? 'pk_live_'
      : null;
  if (!prefix) throw new Error('The Clerk publishable key is invalid.');

  const encodedHost = publishableKey.slice(prefix.length);
  const host = Buffer.from(encodedHost, 'base64').toString('utf8').replace(/\$$/, '');
  if (!/^[a-z0-9.-]+$/i.test(host)) {
    throw new Error('The Clerk publishable key does not contain a valid frontend API host.');
  }
  return `https://${host}`;
}

const publicMethods = new Set([
  'initialize',
  'notifications/initialized',
  'notifications/cancelled',
  'ping',
  'tools/list',
]);

export function isPublicMcpRequest(body: unknown): boolean {
  const messages = Array.isArray(body) ? body : [body];
  return messages.length > 0 && messages.every((message) => (
    typeof message === 'object'
    && message !== null
    && 'method' in message
    && typeof message.method === 'string'
    && publicMethods.has(message.method)
  ));
}
