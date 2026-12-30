import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';

/** Delete one simulation owned by the signed-in user. */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'You must sign in.' }, { status: 401 });

  const { id } = await context.params;
  try {
    const result = await prisma.simulation.deleteMany({
      where: { id, ownerId: user.id },
    });
    if (result.count === 0) {
      return NextResponse.json({ error: 'Simulation not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Could not delete simulation:', error);
    return NextResponse.json({ error: 'Could not delete simulation.' }, { status: 500 });
  }
}
