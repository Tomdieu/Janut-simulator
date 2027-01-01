import { randomInt } from 'node:crypto';
import { NextResponse } from 'next/server';
import { inngest } from '@/inngest/inngest';
import { hashPasswordResetCode, passwordResetRequestSchema } from '@/lib/passwordAuth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = passwordResetRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, email: true, name: true },
  });

  if (user?.email) {
    const now = new Date();
    const previousCode = await prisma.passwordResetCode.findUnique({
      where: { userId: user.id },
      select: { createdAt: true, expiresAt: true, usedAt: true },
    });
    const isInCooldown =
      previousCode &&
      !previousCode.usedAt &&
      previousCode.expiresAt > now &&
      previousCode.createdAt.getTime() > now.getTime() - 60_000;

    if (!isInCooldown) {
      const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
      const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);
      const codeHash = hashPasswordResetCode(user.id, code);

      await prisma.passwordResetCode.upsert({
        where: { userId: user.id },
        create: { userId: user.id, codeHash, expiresAt },
        update: { codeHash, expiresAt, usedAt: null, attempts: 0, createdAt: now },
      });

      await inngest.send({
        name: 'app/user.password_reset_requested',
        data: { email: user.email, name: user.name, code },
      });
    }
  }

  return NextResponse.json({
    ok: true,
    message: 'If an account exists for that email, a reset code will be sent shortly.',
  });
}
