import { createRouter } from "@tanstack/react-router";
import { ExternalStatePage } from "@/components/external-state-page";
import { routeTree } from "@/routeTree.gen";

export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
  defaultNotFoundComponent: () => <ExternalStatePage variant="not_found" />,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
