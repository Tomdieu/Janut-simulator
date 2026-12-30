import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';
import { makeShareSlug, sceneToSaveData } from '@/lib/simulationData';
import type { Scene } from '@/types/flow';

type ShareBody = {
  action?: 'publish' | 'unpublish';
  scene?: Scene;
  expectedUpdatedAt?: string;
  slug?: string;
};

function parseDate(value: unknown): Date | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Publish or unpublish the public link for a simulation owned by the signed-in user. */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'You must sign in.' }, { status: 401 });

  const { id } = await context.params;
  let body: ShareBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const expected = parseDate(body.expectedUpdatedAt);

  if (body.action === 'unpublish') {
    if (!expected) {
      return NextResponse.json(
        { error: 'Reload this simulation before removing its share link.' },
        { status: 409 }
      );
    }
    try {
      const result = await prisma.simulation.updateMany({
        where: { id, ownerId: user.id, updatedAt: expected },
        data: { isPublic: false, shareSlug: null },
      });
      if (result.count === 0) {
        return NextResponse.json(
          { error: 'This simulation changed elsewhere. Reload before removing its share link.' },
          { status: 409 }
        );
      }
      const row = await prisma.simulation.findUnique({ where: { id } });
      return NextResponse.json({ success: true, updatedAt: row?.updatedAt.toISOString() ?? null });
    } catch (error) {
      console.error('Could not remove public link:', error);
      return NextResponse.json({ error: 'Could not remove the public link.' }, { status: 500 });
    }
  }

  const scene = body.scene;
  if (!scene || typeof scene !== 'object' || scene.id !== id) {
    return NextResponse.json({ error: 'A scene with the same id is required.' }, { status: 400 });
  }

  try {
    const saveData = sceneToSaveData(scene, user.id);
    let currentUpdatedAt: Date | null = null;

    if (expected) {
      const result = await prisma.simulation.updateMany({
        where: { id, ownerId: user.id, updatedAt: expected },
        data: saveData as never,
      });
      if (result.count === 0) {
        return NextResponse.json(
          { error: 'This simulation changed elsewhere. Reload it before publishing the share link.' },
          { status: 409 }
        );
      }
    } else {
      try {
        await prisma.simulation.create({
          data: { id, ownerId: user.id, ...saveData } as never,
        });
      } catch (error) {
        if ((error as { code?: string })?.code === 'P2002') {
          return NextResponse.json(
            { error: 'This simulation id already exists. Reload before publishing the share link.' },
            { status: 409 }
          );
        }
        throw error;
      }
    }

    const saved = await prisma.simulation.findUnique({ where: { id } });
    if (!saved) {
      return NextResponse.json({ error: 'Simulation not found.' }, { status: 404 });
    }
    currentUpdatedAt = saved.updatedAt;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      const slug = body.slug || saved.shareSlug || makeShareSlug();
      const existing = await prisma.simulation.findUnique({ where: { shareSlug: slug } });
      if (existing && existing.id !== id) {
        if (body.slug || saved.shareSlug) {
          return NextResponse.json(
            { error: 'This share link belongs to another simulation. Choose a new link.' },
            { status: 409 }
          );
        }
        continue;
      }
      const result = await prisma.simulation.updateMany({
        where: { id, ownerId: user.id, updatedAt: currentUpdatedAt },
        data: { isPublic: true, shareSlug: slug },
      });
      if (result.count === 0) {
        return NextResponse.json(
          { error: 'This simulation changed elsewhere. Reload it before publishing the share link.' },
          { status: 409 }
        );
      }
      const row = await prisma.simulation.findUnique({ where: { id } });
      return NextResponse.json({
        success: true,
        slug,
        updatedAt: row?.updatedAt.toISOString() ?? null,
      });
    }
    return NextResponse.json(
      { error: 'Could not generate a unique link. Try again.' },
      { status: 409 }
    );
  } catch (error) {
    console.error('Could not publish share link:', error);
    return NextResponse.json({ error: 'Could not create the public link.' }, { status: 500 });
  }
}
