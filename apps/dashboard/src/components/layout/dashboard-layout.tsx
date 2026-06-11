import {
  SidebarInset,
  SidebarProvider,
} from "@runsheet/ui/components/ui/sidebar";
import type { ReactNode } from "react";
import { DashboardSidebar } from "@/components/shell/dashboard-sidebar";
import { DashboardTopbar } from "@/components/shell/dashboard-topbar";
import {
  RouteShellProvider,
  useRouteShell,
} from "@/components/shell/route-shell/provider";
import type { AuthenticatedAppBootstrapState } from "@/lib/auth-route-guards";
import { EventSidebar } from "@/modules/events/components/event-sidebar";
import { EventSidebarSkeleton } from "@/modules/events/components/event-sidebar-skeleton";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

type DashboardLayoutProps = {
  authenticatedApp: AuthenticatedAppBootstrapState;
  children: ReactNode;
  workspace: ActiveWorkspace;
};

/** Layout wrapper for authenticated workspace routes. */
export const DashboardLayout = ({
  authenticatedApp,
  children,
  workspace,
}: DashboardLayoutProps) => (
  <SidebarProvider>
    <RouteShellProvider>
      <DashboardLayoutFrame
        authenticatedApp={authenticatedApp}
        workspace={workspace}
      >
        {children}
      </DashboardLayoutFrame>
    </RouteShellProvider>
  </SidebarProvider>
);

const DashboardLayoutFrame = ({
  authenticatedApp,
  children,
  workspace,
}: DashboardLayoutProps) => {
  const { routeShell } = useRouteShell();
  const { sidebar, surface } = routeShell;

  if (surface === "fullscreen") {
    // Self-contained pages render their own chrome (e.g. the attendee detail
    // page brings its own sidebar + panel). No workspace sidebar or inset.
    return <>{children}</>;
  }

  const sidebarNode =
    sidebar.variant === "event" && sidebar.state === "pending" ? (
      <EventSidebarSkeleton />
    ) : sidebar.variant === "event" && sidebar.state === "ready" ? (
      <EventSidebar
        event={sidebar.event}
        workspaceSlug={workspace.slug}
        user={authenticatedApp.me}
      />
    ) : (
      <DashboardSidebar
        activeSection={routeShell.workspaceSection}
        memberships={authenticatedApp.memberships}
        user={authenticatedApp.me}
        workspace={workspace}
      />
    );

  if (surface === "workspace") {
    // Workspace routes own their own chrome: a `WorkspaceRoot` fills the area
    // next to the sidebar with no `SidebarInset` wrap and no padded max-w-7xl
    // container. The pane topbar (breadcrumbs + mobile sidebar trigger) is
    // owned by the page's main pane, not rendered here.
    return (
      <>
        {sidebarNode}
        {children}
      </>
    );
  }

  return (
    <>
      {sidebarNode}
      <SidebarInset>
        <DashboardTopbar />
        <div className="flex flex-col min-w-0 flex-1 px-4 py-0 md:px-7 md:py-7">
          <div className="flex flex-col flex-1 mx-auto w-full max-w-7xl">
            {children}
          </div>
        </div>
      </SidebarInset>
    </>
  );
};
