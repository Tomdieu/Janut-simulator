import { createHash } from 'node:crypto';
import { prisma } from '../prisma';

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Verify an MCP bearer token. Accepts a personal token from the dashboard or
 * an OAuth access token issued to an MCP client. Only SHA-256 hashes are stored.
 * Returns the owner user id, or null when the token is unknown, expired, or revoked.
 */
export async function authenticateMcpToken(token: string): Promise<string | null> {
  if (!token) return null;
  const tokenHash = hashToken(token);

  const personal = await prisma.mcpApiToken.findFirst({
    where: { tokenHash, revokedAt: null },
  });
  if (personal) {
    await prisma.mcpApiToken.update({
      where: { id: personal.id },
      data: { lastUsedAt: new Date() },
    });
    return personal.userId;
  }

  const oauth = await prisma.mcpOAuthToken.findFirst({
    where: {
      accessTokenHash: tokenHash,
      revokedAt: null,
      accessExpiresAt: { gt: new Date() },
    },
  });
  if (!oauth) return null;

  await prisma.mcpOAuthToken.update({
    where: { id: oauth.id },
    data: { lastUsedAt: new Date() },
  });
  return oauth.userId;
}
