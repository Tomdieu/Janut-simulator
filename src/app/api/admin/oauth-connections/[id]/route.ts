import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (guard.response) return guard.response;

  const { id } = await context.params;
  try {
    const connection = await prisma.mcpOAuthToken.findUnique({
      where: { id },
      select: { id: true, revokedAt: true },
    });
    if (!connection) {
      return NextResponse.json({ error: 'OAuth connection not found.' }, { status: 404 });
    }
    if (!connection.revokedAt) {
      await prisma.mcpOAuthToken.update({
        where: { id },
        data: { revokedAt: new Date() },
      });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Could not revoke OAuth connection:', error);
    return NextResponse.json({ error: 'Could not revoke this OAuth connection.' }, { status: 500 });
  }
}
