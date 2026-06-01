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
 * Singleton router consumed by `<RouterProvider>` in `App`, and referenced via
 * the `declare module` augmentation below for type registration.
 * @public
 */
export const router = createAppRouter();

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
