import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import type { AppBootstrapState } from "@/modules/auth/lib/app-bootstrap-state";

export type RouterContext = {
  appBootstrap: AppBootstrapState;
};

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
});

function RootComponent() {
  return <Outlet />;
}
