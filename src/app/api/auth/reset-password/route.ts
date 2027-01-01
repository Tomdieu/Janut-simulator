import { NextResponse } from 'next/server';
import { hashPassword, hashPasswordResetCode, passwordResetSchema } from '@/lib/passwordAuth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = passwordResetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Enter a valid email, six-digit code, and password with at least 8 characters.' },
      { status: 400 },
    );
  }

  const { email, code, password } = parsed.data;
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (!user) {
    return NextResponse.json({ error: 'The reset code is invalid or expired.' }, { status: 400 });
  }

  const codeHash = hashPasswordResetCode(user.id, code);
  const reset = await prisma.passwordResetCode.findFirst({
    where: {
      userId: user.id,
      codeHash,
      expiresAt: { gt: new Date() },
      usedAt: null,
      attempts: { lt: 5 },
    },
    select: { id: true },
  });
  if (!reset) {
    await prisma.passwordResetCode.updateMany({
      where: {
        userId: user.id,
        usedAt: null,
        expiresAt: { gt: new Date() },
        attempts: { lt: 5 },
      },
      data: { attempts: { increment: 1 } },
    });
    return NextResponse.json({ error: 'The reset code is invalid or expired.' }, { status: 400 });
  }

  const passwordHash = await hashPassword(password);
  const now = new Date();
  const consumed = await prisma.$transaction(async (transaction) => {
    const result = await transaction.passwordResetCode.updateMany({
      where: { id: reset.id, usedAt: null, expiresAt: { gt: now }, attempts: { lt: 5 } },
      data: { usedAt: now },
    });
    if (result.count !== 1) return false;

    await transaction.user.update({ where: { id: user.id }, data: { passwordHash } });
    return true;
  });

  if (!consumed) {
    return NextResponse.json({ error: 'The reset code is invalid or expired.' }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
