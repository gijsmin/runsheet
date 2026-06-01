import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

/** Router factory consumed by TanStack Start (client + prerender entries). */
export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
