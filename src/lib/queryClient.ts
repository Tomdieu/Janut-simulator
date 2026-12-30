import { QueryClient } from '@tanstack/react-query';

let browserQueryClient: QueryClient | undefined;

export function getQueryClient(): QueryClient {
  if (typeof window === 'undefined') return new QueryClient();
  browserQueryClient ??= new QueryClient();
  return browserQueryClient;
}

export function userSimulationsQueryKey(userId: string) {
  return ['user-simulations', userId] as const;
}

export function invalidateUserSimulations(userId: string): void {
  void getQueryClient().invalidateQueries({
    queryKey: userSimulationsQueryKey(userId),
    exact: true,
  });
}
