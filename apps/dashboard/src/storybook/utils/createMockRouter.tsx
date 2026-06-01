import { PendingState } from "@runsheet/ui/components/feedback/pending-state";
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { RouteErrorState } from "@/components/routing/route-error-state";
import { RouteNotFoundState } from "@/components/routing/route-not-found-state";
import type { AppBootstrapState } from "@/modules/auth/api/use-app-bootstrap";
import { routeTree } from "@/routeTree.gen";

type CreateMockRouterArgs = {
  route: string;
  appBootstrap: AppBootstrapState;
};

export const createMockRouter = ({
  route,
  appBootstrap,
}: CreateMockRouterArgs) =>
  createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [route] }),
    defaultPreload: "intent",
    defaultPendingComponent: () => <PendingState fullScreen />,
    defaultErrorComponent: () => <RouteErrorState fullScreen />,
    defaultNotFoundComponent: () => <RouteNotFoundState fullScreen />,
    context: {
      appBootstrap,
    },
  });
