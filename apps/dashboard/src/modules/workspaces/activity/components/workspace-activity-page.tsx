import { useTranslation } from "@runsheet/i18n";
import { useMemo, useState } from "react";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import {
  canViewWorkspaceMembers,
  canViewWorkspaceRoles,
} from "@/lib/permissions";
import {
  useWorkspaceActivity,
  type WorkspaceActivityNode,
} from "@/modules/workspaces/activity/api/use-workspace-activity";
import type { ActorOption } from "@/modules/workspaces/activity/components/activity-row";
import { WorkspaceActivityView } from "@/modules/workspaces/activity/components/workspace-activity-view";
import {
  type ActivityFormatContext,
  getWorkspaceActivityActiveFilterChips,
  groupActivityByPeriod,
  hasActiveWorkspaceActivityFilters,
  type WorkspaceActivityFilters,
} from "@/modules/workspaces/activity/lib/activity-feed";
import { hasInvalidWorkspaceActivityDateRange } from "@/modules/workspaces/activity/lib/activity-search";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useWorkspaceMembers } from "@/modules/workspaces/members/api/use-workspace-members";
import { formatUserName } from "@/modules/workspaces/members/lib/member-row-model";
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
  const canLoadMembers = canViewWorkspaceMembers(workspace.permissions);
  const canLoadRoles = canViewWorkspaceRoles(workspace.permissions);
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
    () => buildActorOptions(membersQuery.members, activity.rows, t),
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

const buildActorOptions = (
  members: readonly {
    id: string;
    user: {
      id: string;
      email: string;
      firstName?: string | null;
      lastName?: string | null;
    };
  }[],
  rows: readonly WorkspaceActivityNode[],
  t: ReturnType<typeof useTranslation>,
): ActorOption[] => {
  const options = new Map<string, ActorOption>();
  for (const member of members) {
    options.set(member.user.id, {
      id: member.user.id,
      label: formatUserName(member.user),
      membershipId: member.id,
    });
  }
  for (const row of rows) {
    if (!row.actorUserId || options.has(row.actorUserId)) continue;
    options.set(row.actorUserId, {
      id: row.actorUserId,
      label: formatFallbackActor(row, t),
      membershipId: null,
    });
  }
  return [...options.values()].sort((left, right) =>
    left.label.localeCompare(right.label),
  );
};

const buildActivityFormatContext = ({
  invitations,
  members,
  roles,
}: {
  invitations: readonly {
    id: string;
    email: string;
    role?: { id: string; name: string } | null;
  }[];
  members: readonly {
    id: string;
    user: {
      email: string;
      firstName?: string | null;
      lastName?: string | null;
    };
  }[];
  roles: readonly { id: string; name: string }[];
}): ActivityFormatContext => ({
  invitations: invitations.map((invitation) => ({
    id: invitation.id,
    email: invitation.email,
    role: invitation.role
      ? { id: invitation.role.id, name: invitation.role.name }
      : null,
  })),
  members: members.map((member) => ({
    id: member.id,
    label: formatUserName(member.user),
  })),
  roles: roles.map((role) => ({ id: role.id, name: role.name })),
});

const formatFallbackActor = (
  row: WorkspaceActivityNode,
  t: ReturnType<typeof useTranslation>,
): string => {
  if (row.actorLabel) return row.actorLabel;
  if (row.actorUser) return formatUserName(row.actorUser);
  return row.actorType === "system"
    ? t("activity.actor.system")
    : t("activity.actor.unknown");
};

const getErrorDescription = (
  error: unknown,
  t: ReturnType<typeof useTranslation>,
): string => {
  const appError = coerceAppError(error);
  return appError
    ? t(getSafeAppErrorMessageKey(appError))
    : t("workspaceActivity.error.description");
};
