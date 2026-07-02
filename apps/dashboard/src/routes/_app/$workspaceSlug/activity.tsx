import { translate, useTranslation } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { startTransition, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { WorkspaceActivityPage } from "@/modules/activity/components/workspace-activity-page";
import {
  normalizeWorkspaceActivityRouteSearch,
  parseWorkspaceActivitySearch,
  serializeWorkspaceActivitySearch,
  type WorkspaceActivityRouteSearch,
} from "@/modules/activity/lib/activity-search";
import { DEFAULT_EVENT_LIST_SEARCH } from "@/modules/events/lib/event-list-search";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

export const Route = createFileRoute("/_app/$workspaceSlug/activity")({
  validateSearch: (
    search: Record<string, unknown>,
  ): WorkspaceActivityRouteSearch =>
    normalizeWorkspaceActivityRouteSearch(search),
  staticData: {
    workspaceSection: "activity",
    routeShell: {
      title: translate("workspaceActivity.title"),
      breadcrumbs: [{ label: translate("workspaceActivity.title") }],
    },
  },
  component: WorkspaceActivityRoute,
});

function WorkspaceActivityRoute() {
  const t = useTranslation();
  const workspace = useActiveWorkspace();
  const { workspaceSlug } = Route.useParams();
  const search = Route.useSearch();
  // Stable filters identity so useWorkspaceActivity's run/effect only refire
  // when the search params actually change.
  const filters = useMemo(() => parseWorkspaceActivitySearch(search), [search]);
  const navigate = Route.useNavigate();
  const canViewActivity = workspace.permissions.includes("activity.view");

  useEffect(() => {
    if (canViewActivity) return;
    toast.error(t("workspaceActivity.forbidden"));
    navigate({
      to: "/$workspaceSlug/events",
      params: { workspaceSlug },
      search: DEFAULT_EVENT_LIST_SEARCH,
      replace: true,
    });
  }, [canViewActivity, navigate, t, workspaceSlug]);

  if (!canViewActivity) return null;

  return (
    <WorkspaceActivityPage
      workspace={workspace}
      filters={filters}
      onFiltersChange={(nextFilters) => {
        startTransition(() => {
          navigate({
            search: serializeWorkspaceActivitySearch(nextFilters),
            replace: true,
          });
        });
      }}
    />
  );
}
