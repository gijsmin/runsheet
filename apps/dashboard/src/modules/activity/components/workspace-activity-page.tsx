import { useTranslation } from "@runsheet/i18n";
import { useMemo, useState } from "react";
<<<<<<< Updated upstream
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
=======
import { getAppErrorDescriptionKey } from "@/lib/app-error";
import {
  canViewWorkspaceMembers,
  canViewWorkspaceRoles,
} from "@/lib/permissions";
>>>>>>> Stashed changes
import { useWorkspaceActivity } from "@/modules/activity/api/use-workspace-activity";
import { WorkspaceActivityView } from "@/modules/activity/components/workspace-activity-view";
import {
  buildActivityActorOptions,
  buildActivityFormatContext,
} from "@/modules/activity/lib/activity-context";
import {
  getWorkspaceActivityActiveFilterChips,
  groupActivityByPeriod,
  hasActiveWorkspaceActivityFilters,
  type WorkspaceActivityFilters,
} from "@/modules/activity/lib/activity-feed";
import { hasInvalidWorkspaceActivityDateRange } from "@/modules/activity/lib/activity-search";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useWorkspaceMembers } from "@/modules/workspaces/members/api/use-workspace-members";
import { useRoles } from "@/modules/workspaces/roles/api/use-roles";

export const WorkspaceActivityPage = ({
  filters,
  onFiltersChange,
  workspace,
}: {
  filters: WorkspaceActivityFilters;
  onFiltersChange: (filters: WorkspaceActivityFilters) => void;
  workspace: ActiveWorkspace;
}) => {
  const t = useTranslation();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const canLoadMembers = workspace.permissions.includes(
    "workspace.members.view",
  );
  const canLoadRoles = workspace.permissions.includes("workspace.roles.view");
  const invalidDateRange = hasInvalidWorkspaceActivityDateRange(filters);
  const membersQuery = useWorkspaceMembers(
    canLoadMembers ? workspace.id : null,
    undefined,
    {
      includeRevokedInvitations: true,
      memberStatuses: ["ACTIVE", "REMOVED"],
      openInvitationsOnly: false,
    },
  );
  const rolesQuery = useRoles(canLoadRoles ? workspace.id : null, {
    includeDeleted: true,
  });
  const activity = useWorkspaceActivity({
    workspaceId: workspace.id,
    filters,
    enabled: !invalidDateRange,
  });
  const actorOptions = useMemo(
    () =>
      buildActivityActorOptions({
        members: membersQuery.members,
        rows: activity.rows,
        systemLabel: t("activity.actor.system"),
        unknownLabel: t("activity.actor.unknown"),
      }),
    [activity.rows, membersQuery.members, t],
  );
  const actorOptionsById = useMemo(
    () => new Map(actorOptions.map((actor) => [actor.id, actor])),
    [actorOptions],
  );
  const activeChips = getWorkspaceActivityActiveFilterChips(filters, {
    actors: actorOptions,
  });
  const groups = useMemo(
    () => groupActivityByPeriod(activity.rows, new Date()),
    [activity.rows],
  );
  const isFiltered = hasActiveWorkspaceActivityFilters(filters);
  const formatContext = useMemo(
    () =>
      buildActivityFormatContext({
        members: membersQuery.members,
        invitations: membersQuery.invitations,
        roles: rolesQuery.roles,
      }),
    [membersQuery.invitations, membersQuery.members, rolesQuery.roles],
  );
  const errorMessage = activity.error
    ? getErrorDescription(activity.error, t)
    : null;

  return (
    <WorkspaceActivityView
      workspaceSlug={workspace.slug}
      filters={filters}
      onFiltersChange={onFiltersChange}
      actorOptions={actorOptions}
      actorOptionsById={actorOptionsById}
      activeChips={activeChips}
      isFiltered={isFiltered}
      groups={groups}
      formatContext={formatContext}
      mobileFiltersOpen={mobileFiltersOpen}
      onMobileFiltersOpenChange={setMobileFiltersOpen}
      fetching={activity.fetching}
      hasRows={activity.rows.length > 0}
      invalidDateRange={invalidDateRange}
      errorMessage={errorMessage}
      hasNextPage={activity.hasNextPage}
      loadingMore={activity.loadingMore}
      onRefresh={activity.refetch}
      onLoadMore={activity.loadMore}
    />
  );
};

const getErrorDescription = (
  error: unknown,
  t: ReturnType<typeof useTranslation>,
): string => {
  return t(
    getAppErrorDescriptionKey(error, "workspaceActivity.error.description"),
  );
};
