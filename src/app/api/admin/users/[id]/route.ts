import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';

type UserMutationResult = 'updated' | 'deleted' | 'not-found' | 'self' | 'last-admin';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (guard.response) return guard.response;

  let body: { isAdmin?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  if (typeof body.isAdmin !== 'boolean') {
    return NextResponse.json({ error: 'Choose whether this user should be an admin.' }, { status: 400 });
  }
  const isAdmin = body.isAdmin;

  const { id } = await context.params;
  if (id === guard.userId) {
    return NextResponse.json({ error: 'You cannot change your own admin access.' }, { status: 409 });
  }

  try {
    const result = await prisma.$transaction(
      async (tx): Promise<UserMutationResult> => {
        const user = await tx.user.findUnique({ where: { id }, select: { isAdmin: true } });
        if (!user) return 'not-found';
        if (user.isAdmin && !isAdmin) {
          const adminCount = await tx.user.count({ where: { isAdmin: true } });
          if (adminCount <= 1) return 'last-admin';
        }
        await tx.user.update({ where: { id }, data: { isAdmin } });
        return 'updated';
      },
      { isolationLevel: 'Serializable' }
    );

    if (result === 'not-found') return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    if (result === 'last-admin') {
      return NextResponse.json({ error: 'The last admin account cannot be demoted.' }, { status: 409 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Could not update admin access:', error);
    return NextResponse.json({ error: 'Could not update this user.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (guard.response) return guard.response;

  const { id } = await context.params;
  if (id === guard.userId) {
    return NextResponse.json({ error: 'You cannot delete your own account here.' }, { status: 409 });
  }

  try {
    const result = await prisma.$transaction(
      async (tx): Promise<UserMutationResult> => {
        const user = await tx.user.findUnique({ where: { id }, select: { isAdmin: true } });
        if (!user) return 'not-found';
        if (user.isAdmin) {
          const adminCount = await tx.user.count({ where: { isAdmin: true } });
          if (adminCount <= 1) return 'last-admin';
        }
        await tx.user.delete({ where: { id } });
        return 'deleted';
      },
      { isolationLevel: 'Serializable' }
    );

    if (result === 'not-found') return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    if (result === 'last-admin') {
      return NextResponse.json({ error: 'The last admin account cannot be deleted.' }, { status: 409 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Could not delete admin user:', error);
    return NextResponse.json({ error: 'Could not delete this user.' }, { status: 500 });
  }
}
