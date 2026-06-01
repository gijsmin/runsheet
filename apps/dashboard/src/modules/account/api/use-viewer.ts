import type { AppBootstrapQuery } from "@/graphql/queries/app-bootstrap";
import type { ResultOf } from "@/lib/graphql";
import { useAppBootstrap } from "@/modules/auth/api/use-app-bootstrap";

export type Viewer = NonNullable<ResultOf<typeof AppBootstrapQuery>["me"]>;

/**
 * Selector over the canonical `useAppBootstrap()` exposing the viewer
 * (the authenticated `me` user) plus a `refetch` for cache-busting after
 * a mutation. Returns `null` for unauthenticated / loading states so
 * consumers branch without nullability gymnastics.
 */
export const useViewer = () => {
  const { state, refetch } = useAppBootstrap();
  const viewer = state.status === "authenticated" ? state.me : null;
  return { viewer, refetch };
};
