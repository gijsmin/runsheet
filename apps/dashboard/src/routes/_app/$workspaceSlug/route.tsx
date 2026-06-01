import { useTranslation } from "@runsheet/i18n";
import { PendingState } from "@runsheet/ui/components/feedback/pending-state";
import {
  createFileRoute,
  Outlet,
  useLocation,
  useRouter,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { RouteErrorState } from "@/components/routing/route-error-state";
import { RouteNotFoundState } from "@/components/routing/route-not-found-state";
import { readWorkspaceShellData } from "@/components/shell/route-shell/resolver";
import type { RouteShellResolverContext } from "@/components/shell/route-shell/types";
import { extractAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import { routes } from "@/lib/routes";
import { writeLastWorkspaceSlug } from "@/lib/storage";
import {
  loadWorkspaceBySlug,
  useWorkspaceBySlug,
} from "@/modules/workspaces/api/use-workspace-by-slug";
import {
  type ActiveWorkspace,
  WorkspaceProvider,
} from "@/modules/workspaces/context/workspace-context";

export const Route = createFileRoute("/_app/$workspaceSlug")({
  loader: async ({ location, params }) => {
    if (location.pathname === routes.workspaceClosed(params.workspaceSlug)) {
      return { workspace: null };
    }
    return loadWorkspaceBySlug(params.workspaceSlug);
  },
  pendingComponent: () => <PendingState fullScreen />,
  staticData: {
    workspaceSection: "unknown",
    routeShell: {
      title: workspaceTitle,
      breadcrumbs: workspaceBreadcrumbs,
    },
  },
  component: WorkspaceLayoutRoute,
});

function WorkspaceLayoutRoute() {
  const t = useTranslation();
  const router = useRouter();
  const location = useLocation();
  const { authenticatedApp } = Route.useRouteContext();
  const { workspaceSlug } = Route.useParams();
  const isClosedRoute =
    location.pathname === routes.workspaceClosed(workspaceSlug);
  const [{ data, error, fetching }] = useWorkspaceBySlug(workspaceSlug, {
    pause: isClosedRoute,
  });

  if (isClosedRoute) return <Outlet />;

  if (fetching && !data) {
    return <PendingState fullScreen />;
  }

  if (error) {
    const appError = extractAppError(error);
    return (
      <RouteErrorState
        fullScreen
        message={t(getSafeAppErrorMessageKey(appError))}
        onRetry={() => {
          void router.invalidate();
        }}
      />
    );
  }

  const workspace = data?.workspaceBySlug;
  if (!workspace) {
    return <RouteNotFoundState fullScreen />;
  }

  return (
    <LoadedWorkspaceLayout
      authenticatedApp={authenticatedApp}
      workspace={workspace}
    />
  );
}

function LoadedWorkspaceLayout({
  authenticatedApp,
  workspace,
}: {
  authenticatedApp: ReturnType<
    typeof Route.useRouteContext
  >["authenticatedApp"];
  workspace: ActiveWorkspace;
}) {
  useEffect(() => {
    writeLastWorkspaceSlug(workspace.slug, {
      deactivatedAt: workspace.deactivatedAt,
    });
  }, [workspace.deactivatedAt, workspace.slug]);

  return (
    <WorkspaceProvider workspace={workspace}>
      <DashboardLayout
        authenticatedApp={authenticatedApp}
        workspace={workspace}
      >
        <Outlet />
      </DashboardLayout>
    </WorkspaceProvider>
  );
}

function workspaceTitle(context: RouteShellResolverContext): string {
  return readWorkspaceShellData(context).name;
}

function workspaceBreadcrumbs(context: RouteShellResolverContext) {
  return [{ label: readWorkspaceShellData(context).name }];
}
