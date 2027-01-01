import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser, type SessionUser } from '@/lib/session';
import { verifyPassword } from '@/lib/passwordAuth';
import {
  PROFILE_AVATAR_COLORS,
  PROFILE_NAME_MAX_LENGTH,
} from '@/lib/profileOptions';

function randomAvatarColor(): string {
  return PROFILE_AVATAR_COLORS[Math.floor(Math.random() * PROFILE_AVATAR_COLORS.length)];
}

/** Ensure the signed-in user has a profile row with display defaults. */
async function ensureProfileUser(sessionUser: SessionUser) {
  const email = sessionUser.email || '';
  const fallbackName = email ? email.split('@')[0] : 'New Designer';
  const existing = await prisma.user.findUnique({ where: { id: sessionUser.id } });

  if (!existing) {
    return prisma.user.create({
      data: {
        id: sessionUser.id,
        email: sessionUser.email || null,
        name: sessionUser.name || fallbackName,
        avatarColor: randomAvatarColor(),
      },
    });
  }

  const patch: { name?: string; avatarColor?: string } = {};
  if (!existing.name) patch.name = sessionUser.name || fallbackName;
  if (!existing.avatarColor) patch.avatarColor = randomAvatarColor();
  if (Object.keys(patch).length > 0) {
    return prisma.user.update({ where: { id: existing.id }, data: patch });
  }
  return existing;
}

/** Return the profile for the signed-in user. Add ?details=1 for providers and account counts. */
export async function GET(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  try {
    const user = await ensureProfileUser(sessionUser);
    const profile = toProfile(user);
    const includeDetails = new URL(request.url).searchParams.get('details') === '1';
    if (!includeDetails) {
      return NextResponse.json({ user: profile });
    }

    const now = new Date();
    const [accounts, simulations, activeMcpTokens, activeOAuthConnections] = await Promise.all([
      prisma.account.findMany({
        where: { userId: user.id },
        select: { provider: true },
        orderBy: { provider: 'asc' },
      }),
      prisma.simulation.count({ where: { ownerId: user.id } }),
      prisma.mcpApiToken.count({ where: { userId: user.id, revokedAt: null } }),
      prisma.mcpOAuthToken.count({
        where: {
          userId: user.id,
          revokedAt: null,
          OR: [
            { refreshExpiresAt: { gt: now } },
            { accessExpiresAt: { gt: now } },
          ],
        },
      }),
    ]);

    const providers = Array.from(
      new Set([
        ...accounts.map((account) => account.provider),
        ...(profile.hasPassword ? ['email'] : []),
      ])
    );

    return NextResponse.json({
      user: {
        ...profile,
        providers,
        stats: {
          simulations,
          activeMcpTokens,
          activeOAuthConnections,
        },
      },
    });
  } catch (error) {
    console.error('Could not load profile:', error);
    return NextResponse.json({ error: 'Could not load profile.' }, { status: 500 });
  }
}

/** Update the signed-in user's display name or avatar color. */
export async function PATCH(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: 'You must sign in.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const data: { name?: string; avatarColor?: string } = {};

  if ('name' in input) {
    if (typeof input.name !== 'string') {
      return NextResponse.json({ error: 'Enter a valid name.' }, { status: 400 });
    }
    const name = input.name.trim();
    if (name.length < 1 || name.length > PROFILE_NAME_MAX_LENGTH) {
      return NextResponse.json(
        { error: `Enter a name between 1 and ${PROFILE_NAME_MAX_LENGTH} characters.` },
        { status: 400 }
      );
    }
    data.name = name;
  }

  if ('avatarColor' in input) {
    if (
      typeof input.avatarColor !== 'string' ||
      !(PROFILE_AVATAR_COLORS as readonly string[]).includes(input.avatarColor)
    ) {
      return NextResponse.json({ error: 'Choose one of the available avatar colors.' }, { status: 400 });
    }
    data.avatarColor = input.avatarColor;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 });
  }

  try {
    const user = await ensureProfileUser(sessionUser);
    const updated = await prisma.user.update({ where: { id: user.id }, data });
    return NextResponse.json({ user: toProfile(updated) });
  } catch (error) {
    console.error('Could not update profile:', error);
    return NextResponse.json({ error: 'Could not update profile.' }, { status: 500 });
  }
}

/** Permanently delete the signed-in user's account and all owned data. */
export async function DELETE(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: 'You must sign in.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const input =
    body && typeof body === 'object' && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};
  if (input.confirm !== 'DELETE') {
    return NextResponse.json(
      { error: 'Type DELETE to confirm account deletion.' },
      { status: 400 }
    );
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { id: true, isAdmin: true, passwordHash: true },
    });
    if (!user) {
      return NextResponse.json({ success: true });
    }

    if (user.passwordHash) {
      const password = typeof input.password === 'string' ? input.password : '';
      if (!password || !(await verifyPassword(password, user.passwordHash))) {
        return NextResponse.json(
          { error: 'Enter your current password to delete your account.' },
          { status: 403 }
        );
      }
    }

    const result = await prisma.$transaction(
      async (tx) => {
        const current = await tx.user.findUnique({
          where: { id: user.id },
          select: { isAdmin: true },
        });
        if (!current) return 'not-found' as const;
        if (current.isAdmin) {
          const adminCount = await tx.user.count({ where: { isAdmin: true } });
          if (adminCount <= 1) return 'last-admin' as const;
        }
        await tx.user.delete({ where: { id: user.id } });
        return 'deleted' as const;
      },
      { isolationLevel: 'Serializable' }
    );

    if (result === 'not-found') {
      return NextResponse.json({ success: true });
    }
    if (result === 'last-admin') {
      return NextResponse.json(
        {
          error:
            'The last admin account cannot be deleted. Grant another user admin access first.',
        },
        { status: 409 }
      );
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Could not delete account:', error);
    return NextResponse.json({ error: 'Could not delete your account.' }, { status: 500 });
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
  passwordHash: string | null;
}) {
  return {
    id: user.id,
    name: user.name || 'New Designer',
    email: user.email || '',
    role: user.role || 'Workflow Designer',
    avatarColor: user.avatarColor || PROFILE_AVATAR_COLORS[0],
    isAdmin: Boolean(user.isAdmin),
    createdAt: user.createdAt.toISOString(),
    hasPassword: Boolean(user.passwordHash),
  };
}
