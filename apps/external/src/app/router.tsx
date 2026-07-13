import { type AnyRoute, createRouter } from "@tanstack/react-router";
import { ExternalStatePage } from "@/components/external-state-page";
import { routeTree } from "@/routeTree.gen";

// The generated route tree is intentionally excluded from type-coverage
// accounting; narrow its generated boundary back to the router's public type.
const typedRouteTree = routeTree as unknown as AnyRoute;

export const router = createRouter({
  routeTree: typedRouteTree,
  defaultPreload: "intent",
  defaultNotFoundComponent: () => <ExternalStatePage variant="not_found" />,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
