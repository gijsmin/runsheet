import { QueryClient } from "@tanstack/react-query";

/**
 * The single app-level TanStack Query client. Defaults suit a public
 * request-lifecycle surface, not a long-lived personalized cache: results are
 * always stale (`staleTime: 0`), never retried, and never refetched on window
 * focus / reconnect / remount. Entries are dropped from memory 5 minutes after
 * their last observer unmounts. The cache is in-memory only and never persisted.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      gcTime: 5 * 60 * 1000,
      retry: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      // `false` only suppresses REfetches; the initial fetch (no cached data)
      // still runs on mount.
      refetchOnMount: false,
    },
  },
});
