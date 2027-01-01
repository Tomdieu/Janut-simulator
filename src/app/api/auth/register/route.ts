import { NextResponse } from 'next/server';
import { hashPassword, registrationSchema } from '@/lib/passwordAuth';
import { prisma } from '@/lib/prisma';
import { inngest } from '@/inngest/inngest';

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Enter a valid email and a password with at least 8 characters.' },
      { status: 400 },
    );
  }

  const { email, password } = parsed.data;
  try {
    const user = await prisma.user.create({
      data: {
        email,
        name: email.slice(0, email.indexOf('@')),
        passwordHash: await hashPassword(password),
      },
    });
    try {
      await inngest.send({
        name: 'app/user.signed_up',
        data: { email, name: user.name },
      });
    } catch (error) {
      console.error('Could not send user.signed_up event:', error);
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return NextResponse.json(
        { error: 'An account with that email already exists.' },
        { status: 409 },
      );
    }
    throw error;
  }
}
