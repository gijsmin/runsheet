import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { RotateCcwIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { WorkspaceAvatar } from "@/components/data-display/workspace-avatar";
import { RouteNotFoundState } from "@/components/routing/route-not-found-state";
import { coerceAppError } from "@/lib/app-error";
import { routes } from "@/lib/routes";
import { writeLastWorkspaceSlug } from "@/lib/storage";
import { AuthLayout } from "@/modules/auth/components/auth-layout";
import { useRestorableWorkspace } from "@/modules/workspaces/settings/api/use-restorable-workspace";
import { useRestoreWorkspace } from "@/modules/workspaces/settings/api/use-restore-workspace";
import { getWorkspaceClosedRouteDecision } from "@/modules/workspaces/settings/lib/workspace-closed-route";
import {
  isRestoreWorkspaceSuccessError,
  mapRestoreWorkspaceError,
} from "@/modules/workspaces/settings/lib/workspace-lifecycle-error-map";

export const Route = createFileRoute("/_app/$workspaceSlug/closed")({
  component: ClosedWorkspaceRoute,
});

function ClosedWorkspaceRoute() {
  const { authenticatedApp } = Route.useRouteContext();
  const { workspaceSlug } = Route.useParams();
  const decision = getWorkspaceClosedRouteDecision(
    authenticatedApp.memberships,
    workspaceSlug,
  );

  if (decision.kind === "not-found") return <RouteNotFoundState fullScreen />;

  return (
    <AuthLayout>
      <ClosedWorkspaceCard workspaceId={decision.workspaceId} />
    </AuthLayout>
  );
}

function ClosedWorkspaceCard({ workspaceId }: { workspaceId: string }) {
  const t = useTranslation();
  const router = useRouter();
  const { workspace, fetching, error } = useRestorableWorkspace(workspaceId);
  const {
    restoreWorkspace,
    fetching: restoring,
    refreshBootstrap,
  } = useRestoreWorkspace();
  const [restoreError, setRestoreError] = useState<string | null>(null);

  if (fetching && !workspace) {
    return (
      <div className="flex min-h-60 items-center justify-center">
        <Spinner className="text-muted-foreground" />
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <AlertMessage tone="warning">
        {t(
          error
            ? mapRestoreWorkspaceError(error)
            : "workspaces.closed.errors.notFound",
        )}
      </AlertMessage>
    );
  }

  const deactivatedAt = workspace.deactivatedAt
    ? formatDate(workspace.deactivatedAt)
    : null;
  const actorName = workspace.deactivatedBy
    ? formatUserName(workspace.deactivatedBy)
    : null;

  const handleRestore = async () => {
    try {
      const payload = await restoreWorkspace(workspace.id);
      const restored = payload?.workspace ?? workspace;
      writeLastWorkspaceSlug(restored.slug, {
        deactivatedAt: restored.deactivatedAt,
      });
      toast.success(
        t("workspaces.closed.success", { workspaceName: restored.name }),
      );
      router.history.replace(routes.workspaceEvents(restored.slug));
    } catch (caught) {
      const appError = coerceAppError(caught);
      if (isRestoreWorkspaceSuccessError(appError)) {
        await refreshBootstrap();
        writeLastWorkspaceSlug(workspace.slug, { deactivatedAt: null });
        toast.success(
          t("workspaces.closed.success", { workspaceName: workspace.name }),
        );
        router.history.replace(routes.workspaceEvents(workspace.slug));
        return;
      }
      const message = t(mapRestoreWorkspaceError(appError));
      setRestoreError(message);
      toast.error(message);
    }
  };

  return (
    <div className="mx-auto w-full max-w-lg">
      <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <WorkspaceAvatar workspace={workspace} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold leading-tight text-foreground">
              {t("workspaces.closed.title", {
                workspaceName: workspace.name,
              })}
            </h1>
            <Badge
              variant="secondary"
              className="mt-2 border-status-yellow/30 bg-status-yellow-soft text-status-yellow-fg"
            >
              {t("workspaces.closed.statusBadge")}
            </Badge>
            <p className="mt-2 text-sm leading-6 text-text-3">
              {t("workspaces.closed.subtitle")}
            </p>
          </div>
        </div>

        {deactivatedAt ? (
          <p className="mt-5 rounded-md border border-border bg-surface-2 px-3 py-2 text-xs leading-5 text-text-2">
            {actorName
              ? t("workspaces.closed.deactivatedMeta", {
                  actorName,
                  deactivatedAt,
                })
              : t("workspaces.closed.deactivatedMetaUnknown", {
                  deactivatedAt,
                })}
          </p>
        ) : null}

        {restoreError ? (
          <AlertMessage tone="error" className="mt-5 mb-0">
            {restoreError}
          </AlertMessage>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" render={<Link to="/workspaces" />}>
            {t("workspaces.closed.backToWorkspaces")}
          </Button>
          <Button
            type="button"
            autoFocus
            disabled={restoring}
            onClick={() => void handleRestore()}
          >
            <RotateCcwIcon aria-hidden="true" />
            {restoring
              ? t("workspaces.closed.restoring")
              : t("workspaces.closed.restore")}
          </Button>
        </div>
      </div>
    </div>
  );
}

const formatDate = (value: string): string =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

const formatUserName = (user: {
  firstName?: string | null | undefined;
  lastName?: string | null | undefined;
  email: string;
}): string => {
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
  return fullName || user.email;
};
