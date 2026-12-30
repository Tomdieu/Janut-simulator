import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';

/** List active OAuth apps connected to the signed-in user's MCP endpoint. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'You must sign in.' }, { status: 401 });

  try {
    const now = new Date();
    const rows = await prisma.mcpOAuthToken.findMany({
      where: {
        userId: user.id,
        revokedAt: null,
        OR: [
          { refreshExpiresAt: { gt: now } },
          { accessExpiresAt: { gt: now } },
        ],
      },
      include: { client: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return NextResponse.json({
      connections: rows.map((row) => ({
        id: row.id,
        clientName: row.client.name,
        scope: row.scope,
        createdAt: row.createdAt.toISOString(),
        lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
      })),
    });
  } catch (error) {
    console.error('Could not load OAuth connections:', error);
    return NextResponse.json({ error: 'Could not load connected apps.' }, { status: 500 });
  }
}
