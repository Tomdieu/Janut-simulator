import { createHash, randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** List MCP tokens for the signed-in user. Token values are never returned again. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'You must sign in.' }, { status: 401 });
  try {
    const rows = await prisma.mcpApiToken.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return NextResponse.json({
      tokens: rows.map((row) => ({
        id: row.id,
        name: row.name,
        createdAt: row.createdAt.toISOString(),
        lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
        revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
      })),
    });
  } catch (error) {
    console.error('Could not load MCP tokens:', error);
    return NextResponse.json({ error: 'Could not load MCP tokens.' }, { status: 500 });
  }
}

/** Create a new MCP bearer token. The plain token is shown only in this response. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'You must sign in.' }, { status: 401 });

  let body: { name?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const name = (body.name || '').trim().slice(0, 80);
  if (!name) return NextResponse.json({ error: 'Enter a token name.' }, { status: 400 });

  try {
    const token = `jmcp_${randomBytes(32).toString('base64url')}`;
    const row = await prisma.mcpApiToken.create({
      data: { userId: user.id, name, tokenHash: hashToken(token) },
    });
    return NextResponse.json(
      {
        token,
        record: {
          id: row.id,
          name: row.name,
          createdAt: row.createdAt.toISOString(),
          lastUsedAt: null,
          revokedAt: null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Could not create MCP token:', error);
    return NextResponse.json({ error: 'Could not create MCP token.' }, { status: 500 });
  }
}
