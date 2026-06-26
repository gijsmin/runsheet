import { createRootRoute, Outlet } from "@tanstack/react-router";

/**
 * Root route for the external app. No chrome, nav, sidebar, profile, or auth —
 * surfaces (briefings now; partner portals / public forms later) compose their
 * own layout under their route segment.
 */
export const Route = createRootRoute({
  component: RootComponent,
});

function RootComponent() {
  return <Outlet />;
}
