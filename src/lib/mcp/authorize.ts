import { prisma } from '../prisma';

/** Find a registered OAuth client and confirm the redirect URI was registered. */
export async function loadAuthorizeClient(clientId: string, redirectUri: string) {
  if (!clientId || !redirectUri) return null;
  const client = await prisma.mcpOAuthClient.findUnique({ where: { id: clientId } });
  if (!client) return null;
  const redirectUris = (client.redirectUris as string[]) || [];
  if (!redirectUris.includes(redirectUri)) return null;
  return client;
}
