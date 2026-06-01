import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import type { AppBootstrapState } from "@/modules/auth/lib/app-bootstrap-state";

/** Cross-cutting state available to every route. Extended by later tasks. */
export type RouterContext = {
  appBootstrap: AppBootstrapState;
};

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
});

function RootComponent() {
  return <Outlet />;
}
