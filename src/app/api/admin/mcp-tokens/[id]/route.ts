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
    const token = await prisma.mcpApiToken.findUnique({
      where: { id },
      select: { id: true, revokedAt: true },
    });
    if (!token) return NextResponse.json({ error: 'MCP token not found.' }, { status: 404 });
    if (!token.revokedAt) {
      await prisma.mcpApiToken.update({
        where: { id },
        data: { revokedAt: new Date() },
      });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Could not revoke MCP token:', error);
    return NextResponse.json({ error: 'Could not revoke this MCP token.' }, { status: 500 });
  }
}
