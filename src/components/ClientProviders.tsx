'use client';

import React, { useEffect } from 'react';
import { SessionProvider, signOut, useSession } from 'next-auth/react';
import { Analytics } from '@vercel/analytics/react';
import { ErrorBoundary } from './ErrorBoundary';
import { useAuthStore } from '../store/useAuthStore';
import '../lib/posthog';

/** Connects the NextAuth session to the app's auth store. */
function SessionAuthBridge() {
  const { data: session, status } = useSession();

  useEffect(() => {
    useAuthStore.getState().bindSignOut(() => signOut({ redirectTo: '/' }));
    return () => {
      useAuthStore.getState().bindSignOut(null);
    };
  }, []);

  useEffect(() => {
    if (status === 'loading') return;
    if (!session?.user?.id) {
      void useAuthStore.getState().applySessionUser(null);
      return;
    }
    void useAuthStore.getState().applySessionUser({
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
    });
    // Only re-run when the signed-in user changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, session?.user?.id]);

  return null;
}

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ErrorBoundary>
        <SessionAuthBridge />
        {children}
        <Analytics />
      </ErrorBoundary>
    </SessionProvider>
  );
}
