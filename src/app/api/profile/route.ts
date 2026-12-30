import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';

const AVATAR_COLORS = ['#0284c7', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];

/** Return the profile for the signed-in user. Creates defaults when fields are missing. */
export async function GET() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  try {
    const email = sessionUser.email || '';
    const fallbackName = email ? email.split('@')[0] : 'New Designer';
    const existing = await prisma.user.findUnique({ where: { id: sessionUser.id } });

    if (!existing) {
      const created = await prisma.user.create({
        data: {
          id: sessionUser.id,
          email: sessionUser.email || null,
          name: sessionUser.name || fallbackName,
          avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
        },
      });
      return NextResponse.json({ user: toProfile(created) });
    }

    const patch: { name?: string; avatarColor?: string } = {};
    if (!existing.name) patch.name = sessionUser.name || fallbackName;
    if (!existing.avatarColor) {
      patch.avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    }
    if (Object.keys(patch).length > 0) {
      const updated = await prisma.user.update({ where: { id: existing.id }, data: patch });
      return NextResponse.json({ user: toProfile(updated) });
    }
    return NextResponse.json({ user: toProfile(existing) });
  } catch (error) {
    console.error('Could not load profile:', error);
    return NextResponse.json({ error: 'Could not load profile.' }, { status: 500 });
  }
}

function toProfile(user: {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  avatarColor: string;
  isAdmin: boolean;
  createdAt: Date;
}) {
  return {
    id: user.id,
    name: user.name || 'New Designer',
    email: user.email || '',
    role: user.role || 'Workflow Designer',
    avatarColor: user.avatarColor || AVATAR_COLORS[0],
    isAdmin: Boolean(user.isAdmin),
    createdAt: user.createdAt.toISOString(),
  };
}
