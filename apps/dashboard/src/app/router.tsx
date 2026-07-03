import { PendingState } from "@runsheet/ui/components/feedback/pending-state";
import { createRouter } from "@tanstack/react-router";
import { RouteErrorState } from "@/components/routing/route-error-state";
import { RouteNotFoundState } from "@/components/routing/route-not-found-state";
import type { AppBootstrapState } from "@/modules/auth/lib/app-bootstrap-state";
import { routeTree } from "@/routeTree.gen";

const initialAppBootstrap: AppBootstrapState = { status: "loading" };

/**
 * Builds a fresh router instance with the current bootstrap state. Used by
 * tests and by the app shell so route guards never see stale loading context.
 */
export const createAppRouter = (
  appBootstrap: AppBootstrapState = initialAppBootstrap,
) =>
  createRouter({
    routeTree,
    defaultPreload: "intent",
    defaultPendingComponent: () => <PendingState fullScreen />,
    defaultErrorComponent: () => <RouteErrorState fullScreen />,
    defaultNotFoundComponent: () => <RouteNotFoundState fullScreen />,
    context: {
      appBootstrap,
    },
  });

/**
 * Type-registration anchor: `App` builds its own instance via
 * `createAppRouter`, but TanStack's `Register` augmentation needs a concrete
 * `const` to infer route types from (an inline `ReturnType<...>` breaks Link
 * param/search inference).
 */
// Not exported: only the `declare module` below reads `typeof router`. knip
// can't see that usage, so exporting it would read as dead code.
const router = createAppRouter();

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
