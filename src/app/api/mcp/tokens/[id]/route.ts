import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';

/** Revoke one MCP token owned by the signed-in user. */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'You must sign in.' }, { status: 401 });

  const { id } = await context.params;
  try {
    const result = await prisma.mcpApiToken.updateMany({
      where: { id, userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (result.count === 0) {
      return NextResponse.json({ error: 'Token not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Could not revoke MCP token:', error);
    return NextResponse.json({ error: 'Could not revoke MCP token.' }, { status: 500 });
  }
}
