import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { rowToScene, SimulationRow } from '@/lib/simulationData';

/** Read a public shared simulation by its short slug. Works without an account. */
export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slug) return NextResponse.json({ scene: null }, { status: 404 });
  try {
    const row = await prisma.simulation.findFirst({
      where: { shareSlug: slug, isPublic: true },
    });
    if (!row) return NextResponse.json({ scene: null }, { status: 404 });
    return NextResponse.json({ scene: rowToScene(row as SimulationRow) });
  } catch (error) {
    console.error('Could not load shared simulation:', error);
    return NextResponse.json({ error: 'Could not load shared simulation.' }, { status: 500 });
  }
}
