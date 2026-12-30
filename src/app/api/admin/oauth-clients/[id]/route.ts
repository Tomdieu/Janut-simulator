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
    const result = await prisma.mcpOAuthClient.deleteMany({ where: { id } });
    if (result.count === 0) {
      return NextResponse.json({ error: 'OAuth client not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Could not delete OAuth client:', error);
    return NextResponse.json({ error: 'Could not delete this OAuth client.' }, { status: 500 });
  }
}
