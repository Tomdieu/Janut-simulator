import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';

export async function requireAdmin() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return {
      userId: null,
      response: NextResponse.json({ error: 'You must sign in.' }, { status: 401 }),
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { isAdmin: true },
  });
  if (!user?.isAdmin) {
    return {
      userId: null,
      response: NextResponse.json({ error: 'Admin access is required.' }, { status: 403 }),
    };
  }

  return { userId: sessionUser.id, response: null };
}
