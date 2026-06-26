import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { queryClient } from "@/app/query-client";
import { router } from "@/app/router";

/**
 * App root: a non-credentialed shell wiring TanStack Query (request lifecycle)
 * around TanStack Router. No auth/session/urql; the query cache is in-memory and
 * never persisted.
 */
export const Providers = () => (
  <QueryClientProvider client={queryClient}>
    <RouterProvider router={router} />
  </QueryClientProvider>
);
