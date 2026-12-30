import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';

/** Read operational records without returning stored credentials or token hashes. */
export async function GET() {
  const guard = await requireAdmin();
  if (guard.response) return guard.response;

  try {
    const [simulationRows, profileRows, tokenRows, clientRows, oauthRows] = await Promise.all([
      prisma.simulation.findMany({
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          title: true,
          ownerId: true,
          flowchartType: true,
          category: true,
          isPublic: true,
          shareSlug: true,
          data: true,
          createdAt: true,
          updatedAt: true,
          owner: { select: { name: true, email: true } },
        },
      }),
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isAdmin: true,
          createdAt: true,
          accounts: { select: { id: true, provider: true } },
          _count: { select: { simulations: true, mcpTokens: true, mcpOAuthTokens: true } },
        },
      }),
      prisma.mcpApiToken.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          userId: true,
          createdAt: true,
          lastUsedAt: true,
          revokedAt: true,
          user: { select: { name: true, email: true } },
        },
      }),
      prisma.mcpOAuthClient.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          redirectUris: true,
          tokenEndpointAuthMethod: true,
          scope: true,
          createdAt: true,
          _count: { select: { codes: true, tokens: true } },
        },
      }),
      prisma.mcpOAuthToken.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          clientId: true,
          userId: true,
          scope: true,
          accessExpiresAt: true,
          refreshExpiresAt: true,
          lastUsedAt: true,
          revokedAt: true,
          createdAt: true,
          client: { select: { name: true } },
          user: { select: { name: true, email: true } },
        },
      }),
    ]);

    const simulations = simulationRows.map((row) => {
      const data = (row.data && typeof row.data === 'object' ? row.data : {}) as {
        nodes?: unknown[];
        edges?: unknown[];
        ownerName?: string;
      };
      return {
        id: row.id,
        title: row.title || 'Untitled Flowchart',
        ownerId: row.ownerId || null,
        ownerName: row.owner.name || data.ownerName || null,
        ownerEmail: row.owner.email || null,
        flowchartType: row.flowchartType || 'process',
        category: row.category || null,
        isPublic: Boolean(row.isPublic),
        shareSlug: row.shareSlug || null,
        nodeCount: Array.isArray(data.nodes) ? data.nodes.length : 0,
        edgeCount: Array.isArray(data.edges) ? data.edges.length : 0,
        createdAt: row.createdAt ? row.createdAt.toISOString() : null,
        updatedAt: row.updatedAt ? row.updatedAt.toISOString() : null,
      };
    });

    const publicCountByOwner = new Map<string, number>();
    for (const simulation of simulations) {
      if (simulation.ownerId && simulation.isPublic) {
        publicCountByOwner.set(
          simulation.ownerId,
          (publicCountByOwner.get(simulation.ownerId) ?? 0) + 1
        );
      }
    }

    const users = profileRows.map((row) => {
      return {
        id: row.id,
        name: row.name || 'Unnamed user',
        email: row.email || null,
        role: row.role || 'Workflow Designer',
        isAdmin: Boolean(row.isAdmin),
        simulationCount: row._count.simulations,
        publicCount: publicCountByOwner.get(row.id) ?? 0,
        mcpTokenCount: row._count.mcpTokens,
        oauthConnectionCount: row._count.mcpOAuthTokens,
        linkedAccounts: row.accounts.map((account) => ({
          id: account.id,
          provider: account.provider,
        })),
        createdAt: row.createdAt ? row.createdAt.toISOString() : null,
      };
    });

    const mcpTokens = tokenRows.map((row) => ({
      id: row.id,
      name: row.name,
      userId: row.userId,
      userName: row.user.name || 'Unnamed user',
      userEmail: row.user.email,
      createdAt: row.createdAt.toISOString(),
      lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
      revokedAt: row.revokedAt?.toISOString() ?? null,
    }));

    const oauthClients = clientRows.map((row) => ({
      id: row.id,
      name: row.name,
      redirectUris: Array.isArray(row.redirectUris)
        ? row.redirectUris.filter((uri): uri is string => typeof uri === 'string')
        : [],
      tokenEndpointAuthMethod: row.tokenEndpointAuthMethod,
      scope: row.scope,
      createdAt: row.createdAt.toISOString(),
      authorizationCount: row._count.codes,
      connectionCount: row._count.tokens,
    }));

    const now = Date.now();
    const oauthConnections = oauthRows.map((row) => {
      const active =
        row.revokedAt === null &&
        (row.accessExpiresAt.getTime() > now ||
          (row.refreshExpiresAt?.getTime() ?? 0) > now);
      const expiryTime = Math.max(
        row.accessExpiresAt.getTime(),
        row.refreshExpiresAt?.getTime() ?? 0
      );
      return {
        id: row.id,
        clientName: row.client.name,
        clientId: row.clientId,
        userId: row.userId,
        userName: row.user.name || 'Unnamed user',
        userEmail: row.user.email,
        scope: row.scope,
        createdAt: row.createdAt.toISOString(),
        lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
        expiresAt: new Date(expiryTime).toISOString(),
        revokedAt: row.revokedAt?.toISOString() ?? null,
        active,
      };
    });

    return NextResponse.json({
      data: {
        simulations,
        users,
        mcpTokens,
        oauthClients,
        oauthConnections,
        totals: {
          simulations: simulations.length,
          users: users.length,
          publicLinks: simulations.filter((sim) => sim.isPublic).length,
          nodes: simulations.reduce((sum, sim) => sum + sim.nodeCount, 0),
          linkedAccounts: users.reduce((sum, user) => sum + user.linkedAccounts.length, 0),
          mcpTokens: mcpTokens.length,
          activeMcpTokens: mcpTokens.filter((token) => !token.revokedAt).length,
          oauthClients: oauthClients.length,
          activeOAuthConnections: oauthConnections.filter((connection) => connection.active).length,
        },
      },
    });
  } catch (error) {
    console.error('Could not load admin data:', error);
    return NextResponse.json({ error: 'Could not load the admin data.' }, { status: 500 });
  }
}
