import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';

/** Remove the public link of any simulation (admin only). */
export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (guard.response) return guard.response;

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
  if (guard.response) return guard.response;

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
