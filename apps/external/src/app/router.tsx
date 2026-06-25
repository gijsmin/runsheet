import { createRouter } from "@tanstack/react-router";
import { routeTree } from "@/routeTree.gen";

/** Singleton router consumed by `<RouterProvider>` in `App`. */
export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
