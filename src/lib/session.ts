import { auth } from '@/auth';

export interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
}

/** Returns the signed-in NextAuth user, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    name: session.user.name ?? null,
    email: session.user.email ?? null,
  };
}
