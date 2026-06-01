import { useTranslation } from "@runsheet/i18n";
import { PendingState } from "@runsheet/ui/components/feedback/pending-state";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { RouteErrorState } from "@/components/routing/route-error-state";
import { getSafeAppErrorMessageKey } from "@/lib/app-error";
import {
  getIndexRedirectTarget,
  type IndexRedirectTarget,
} from "@/lib/index-redirect";
import { safeNextPath } from "@/lib/safe-next";
import { readLastWorkspaceSlug, writeLastWorkspaceSlug } from "@/lib/storage";
import { useAppBootstrap } from "@/modules/auth/api/use-app-bootstrap";

type IndexSearch = { next?: string };

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): IndexSearch => {
    const raw = typeof search.next === "string" ? search.next : undefined;
    const next = safeNextPath(raw) ?? undefined;
    return next === undefined ? {} : { next };
  },
  pendingComponent: () => <PendingState fullScreen />,
  errorComponent: () => <RouteErrorState fullScreen />,
  component: IndexRoute,
});

function IndexRoute() {
  const t = useTranslation();
  const router = useRouter();
  const search = Route.useSearch();
  const { state, refetch } = useAppBootstrap();

  useEffect(() => {
    if (state.status === "loading" || state.status === "error") return;
    const isAuthenticated = state.status === "authenticated";
    const memberships = isAuthenticated
      ? state.memberships.map((m) => ({ workspace: m.workspace }))
      : [];
    const target = getIndexRedirectTarget({
      isAuthenticated,
      memberships,
      lastWorkspaceSlug: readLastWorkspaceSlug(),
      next: safeNextPath(search.next ?? null),
    });
    navigateToTarget(router, target);
  }, [state, router, search.next]);

  if (state.status === "error") {
    return (
      <RouteErrorState
        fullScreen
        message={t(getSafeAppErrorMessageKey(state.error))}
        onRetry={() => refetch({ requestPolicy: "network-only" })}
      />
    );
  }

  return (
    <div
      data-route="index"
      className="flex min-h-svh items-center justify-center bg-background"
    >
      <Spinner className="text-muted-foreground" />
    </div>
  );
}

const navigateToTarget = (
  router: ReturnType<typeof useRouter>,
  target: IndexRedirectTarget,
): void => {
  switch (target.kind) {
    case "login": {
      const path = target.next
        ? `/login?next=${encodeURIComponent(target.next)}`
        : "/login";
      router.history.replace(path);
      return;
    }
    case "workspaces-new": {
      router.history.replace("/workspaces/new");
      return;
    }
    case "workspace-events": {
      writeLastWorkspaceSlug(target.workspaceSlug);
      router.history.replace(
        `/${encodeURIComponent(target.workspaceSlug)}/events`,
      );
      return;
    }
    case "workspaces": {
      router.history.replace("/workspaces");
      return;
    }
  }
};
