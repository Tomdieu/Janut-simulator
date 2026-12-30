import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';
import { sceneToSaveData, rowToScene, SimulationRow } from '@/lib/simulationData';
import type { Scene } from '@/types/flow';

/** List the signed-in user's simulations. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'You must sign in.' }, { status: 401 });

  try {
    const rows = await prisma.simulation.findMany({
      where: { ownerId: user.id },
      orderBy: { updatedAt: 'desc' },
    });
    return NextResponse.json({ scenes: (rows as SimulationRow[]).map(rowToScene) });
  } catch (error) {
    console.error('Could not load simulations:', error);
    return NextResponse.json({ error: 'Could not load simulations.' }, { status: 500 });
  }
}

/**
 * Save one simulation for the signed-in user.
 * With expectedUpdatedAt, the write happens only when the row did not change.
 */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'You must sign in.' }, { status: 401 });

  let body: { scene?: Scene; expectedUpdatedAt?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const scene = body.scene;
  if (!scene || typeof scene !== 'object' || typeof scene.id !== 'string' || !scene.id) {
    return NextResponse.json({ error: 'A scene with an id is required.' }, { status: 400 });
  }

  const data = sceneToSaveData(scene, user.id);
  const expectedDate = body.expectedUpdatedAt ? new Date(body.expectedUpdatedAt) : null;

  try {
    if (expectedDate && !Number.isNaN(expectedDate.getTime())) {
      const result = await prisma.simulation.updateMany({
        where: { id: scene.id, ownerId: user.id, updatedAt: expectedDate },
        data: data as never,
      });
      if (result.count === 0) {
        return NextResponse.json(
          { error: 'conflict', message: 'This simulation changed elsewhere. Reload before editing.' },
          { status: 409 }
        );
      }
      const row = await prisma.simulation.findUnique({ where: { id: scene.id } });
      return NextResponse.json({ updatedAt: row?.updatedAt.toISOString() ?? null });
    }

    const row = await prisma.simulation.create({
      data: { id: scene.id, ownerId: user.id, ...data } as never,
    });
    return NextResponse.json({ updatedAt: row.updatedAt.toISOString() }, { status: 201 });
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === 'P2002') {
      return NextResponse.json(
        { error: 'conflict', message: 'This simulation id already exists. Reload before editing.' },
        { status: 409 }
      );
    }
    console.error('Could not save simulation:', error);
    return NextResponse.json({ error: 'Could not save simulation.' }, { status: 500 });
  }
}
