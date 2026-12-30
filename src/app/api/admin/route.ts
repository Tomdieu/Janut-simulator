import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';

/** Read every simulation and every user for the admin dashboard. */
export async function GET() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return NextResponse.json({ error: 'You must sign in.' }, { status: 401 });

  try {
    const me = await prisma.user.findUnique({ where: { id: sessionUser.id } });
    if (!me?.isAdmin) {
      return NextResponse.json({ error: 'Admin access is required.' }, { status: 403 });
    }

    const [rows, profileRows] = await Promise.all([
      prisma.simulation.findMany({ orderBy: { updatedAt: 'desc' }, take: 500 }),
      prisma.user.findMany({ orderBy: { createdAt: 'desc' }, take: 500 }),
    ]);

    const nameById = new Map<string, string>();
    for (const row of profileRows) {
      if (row.name) nameById.set(row.id, row.name);
    }

    const simulations = rows.map((row) => {
      const data = (row.data && typeof row.data === 'object' ? row.data : {}) as {
        nodes?: unknown[];
        edges?: unknown[];
        ownerName?: string;
      };
      return {
        id: row.id,
        title: row.title || 'Untitled Flowchart',
        ownerId: row.ownerId || null,
        ownerName: nameById.get(row.ownerId) || data.ownerName || null,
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

    const users = profileRows.map((row) => {
      const mine = simulations.filter((sim) => sim.ownerId === row.id);
      return {
        id: row.id,
        name: row.name || 'Unnamed user',
        role: row.role || 'Workflow Designer',
        isAdmin: Boolean(row.isAdmin),
        simulationCount: mine.length,
        publicCount: mine.filter((sim) => sim.isPublic).length,
        createdAt: row.createdAt ? row.createdAt.toISOString() : null,
      };
    });

    return NextResponse.json({
      data: {
        simulations,
        users,
        totals: {
          simulations: simulations.length,
          users: users.length,
          publicLinks: simulations.filter((sim) => sim.isPublic).length,
          nodes: simulations.reduce((sum, sim) => sum + sim.nodeCount, 0),
        },
      },
    });
  } catch (error) {
    console.error('Could not load admin data:', error);
    return NextResponse.json({ error: 'Could not load the admin data.' }, { status: 500 });
  }
}
