import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';

async function requireAdmin() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return { error: 'You must sign in.', status: 401 as const };
  const me = await prisma.user.findUnique({ where: { id: sessionUser.id } });
  if (!me?.isAdmin) return { error: 'Admin access is required.', status: 403 as const };
  return { error: null, status: 200 as const };
}

/** Remove the public link of any simulation (admin only). */
export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const { id } = await context.params;
  try {
    const result = await prisma.simulation.updateMany({
      where: { id },
      data: { isPublic: false, shareSlug: null },
    });
    if (result.count === 0) {
      return NextResponse.json({ error: 'Simulation not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Could not unpublish simulation:', error);
    return NextResponse.json({ error: 'Could not remove the public link.' }, { status: 500 });
  }
}

/** Delete any simulation (admin only). */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const { id } = await context.params;
  try {
    const result = await prisma.simulation.deleteMany({ where: { id } });
    if (result.count === 0) {
      return NextResponse.json({ error: 'Simulation not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Could not delete simulation:', error);
    return NextResponse.json({ error: 'Could not delete this simulation.' }, { status: 500 });
  }
}
