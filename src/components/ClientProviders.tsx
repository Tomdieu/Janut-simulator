'use client';

import React, { useEffect, useRef } from 'react';
import { SessionProvider, signOut, useSession } from 'next-auth/react';
import { QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query';
import { Analytics } from '@vercel/analytics/react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { ErrorBoundary } from './ErrorBoundary';
import { useAuthStore } from '../store/useAuthStore';
import { useSimulationsStore } from '../store/useSimulationsStore';
import { apiFetch } from '../lib/apiClient';
import { getQueryClient, userSimulationsQueryKey } from '../lib/queryClient';
import type { Scene } from '../types/flow';
import '../lib/posthog';

const SIMULATIONS_REFRESH_INTERVAL = 10_000;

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

/** Keeps the client simulation library in sync with server-side and MCP changes. */
function SimulationRefreshBridge() {
  const userId = useAuthStore((state) => state.currentUser?.id ?? null);
  const queryClient = useQueryClient();
  const previousUserId = useRef(userId);
  const { data, error } = useQuery({
    queryKey: userSimulationsQueryKey(userId ?? ''),
    queryFn: async () => {
      if (!userId) throw new Error('You must sign in to load simulations.');
      const result = await apiFetch<{ scenes: Scene[] }>('/api/simulations', {
        cache: 'no-store',
      });
      return result.scenes ?? [];
    },
    enabled: userId !== null,
    refetchInterval: SIMULATIONS_REFRESH_INTERVAL,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (userId && data) {
      useSimulationsStore.getState().syncRemoteScenes(userId, data);
    }
  }, [data, userId]);

  useEffect(() => {
    if (userId && error) {
      const message = error instanceof Error ? error.message : 'Could not load simulations.';
      useSimulationsStore.getState().setLoadError(message);
    }
  }, [error, userId]);

  useEffect(() => {
    const previousId = previousUserId.current;
    if (previousId && previousId !== userId) {
      queryClient.removeQueries({
        queryKey: userSimulationsQueryKey(previousId),
        exact: true,
      });
    }
    previousUserId.current = userId;
  }, [queryClient, userId]);

  return null;
}

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      <TooltipProvider>
        <SessionProvider>
          <ErrorBoundary>
            <SessionAuthBridge />
            <SimulationRefreshBridge />
            {children}
            <Analytics />
            <Toaster position="bottom-right" />
          </ErrorBoundary>
        </SessionProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
