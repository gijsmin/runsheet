import { createRouter } from "@tanstack/react-router";
import { ExternalStatePage } from "@/components/external-state-page";
import { routeTree } from "@/routeTree.gen";

/** Singleton router consumed by `<RouterProvider>` in `Providers`. */
export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
  // Unknown routes (and explicit notFound) render the generic external state
  // page rather than an error — and reveal nothing about valid surfaces.
  defaultNotFoundComponent: () => (
    <ExternalStatePage
      title="Page not found"
      body="Check the link you were sent, or open your personal link to view your briefing."
    />
  ),
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
