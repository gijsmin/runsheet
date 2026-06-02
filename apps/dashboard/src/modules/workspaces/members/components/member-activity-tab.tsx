import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { useEffect, useMemo, useState } from "react";
import { canViewWorkspaceRoles } from "@/lib/permissions";
import { ActivityTimeline } from "@/modules/workspaces/activity/components/activity-timeline";
import {
  buildActivityActorOptions,
  buildActivityFormatContext,
} from "@/modules/workspaces/activity/lib/activity-context";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import {
  useWorkspaceMemberActivity,
  type WorkspaceMemberActivityFilter,
} from "@/modules/workspaces/members/api/use-workspace-member-activity";
import type {
  WorkspaceInvitationRow,
  WorkspaceMemberDetail,
} from "@/modules/workspaces/members/api/use-workspace-members";
import {
  MemberActivityEmpty,
  MemberActivityError,
  MemberActivitySkeleton,
} from "@/modules/workspaces/members/components/member-activity-tab/activity-feedback";
import { MemberActivityFilterToolbar } from "@/modules/workspaces/members/components/member-activity-tab/activity-filter-toolbar";
import {
  getUniqueActivityEvents,
  groupMemberActivityRows,
} from "@/modules/workspaces/members/lib/member-activity";
import { useRoles } from "@/modules/workspaces/roles/api/use-roles";

export const MemberActivityTab = ({
  workspace,
  workspaceMembershipId,
  members,
  invitations,
}: {
  workspace: ActiveWorkspace;
  workspaceMembershipId: string;
  members: readonly WorkspaceMemberDetail[];
  invitations: readonly WorkspaceInvitationRow[];
}) => {
  const t = useTranslation();
  const [search, setSearch] = useState("");
  const [eventId, setEventId] = useState("all");
  const [type, setType] = useState("all");
  const [eventOptions, setEventOptions] = useState<
    ReturnType<typeof getUniqueActivityEvents>
  >([]);
  const activityFilter = useMemo<WorkspaceMemberActivityFilter>(
    () => ({
      query: search.trim() || null,
      eventIds: eventId === "all" ? null : [eventId],
      types: type === "all" ? null : [type],
    }),
    [eventId, search, type],
  );
  const activity = useWorkspaceMemberActivity({
    workspaceId: workspace.id,
    workspaceMembershipId,
    filter: activityFilter,
  });
  const rolesQuery = useRoles(
    canViewWorkspaceRoles(workspace.permissions) ? workspace.id : null,
    { includeDeleted: true },
  );
  const groups = groupMemberActivityRows(activity.rows, new Date());
  const actorOptions = useMemo(
    () =>
      buildActivityActorOptions({
        members,
        rows: activity.rows,
        systemLabel: t("activity.actor.system"),
        unknownLabel: t("activity.actor.unknown"),
      }),
    [activity.rows, members, t],
  );
  const actorOptionsById = useMemo(
    () => new Map(actorOptions.map((actor) => [actor.id, actor])),
    [actorOptions],
  );
  const activityFormatContext = useMemo(
    () =>
      buildActivityFormatContext({
        invitations,
        members,
        roles: rolesQuery.roles,
      }),
    [invitations, members, rolesQuery.roles],
  );

  useEffect(() => {
    setSearch("");
    setEventId("all");
    setType("all");
    setEventOptions([]);
  }, [workspaceMembershipId]);

  useEffect(() => {
    const nextEvents = getUniqueActivityEvents(activity.rows);
    if (nextEvents.length === 0) return;
    setEventOptions((current) => mergeEventOptions(current, nextEvents));
  }, [activity.rows]);

  return (
    <div className="flex flex-col">
      <MemberActivityFilterToolbar
        search={search}
        eventId={eventId}
        type={type}
        eventOptions={eventOptions}
        onSearchChange={setSearch}
        onEventIdChange={setEventId}
        onTypeChange={setType}
      />

      {activity.error ? (
        <MemberActivityError onRetry={activity.refetch} />
      ) : null}

      {activity.fetching && activity.rows.length === 0 ? (
        <MemberActivitySkeleton />
      ) : null}

      {!activity.fetching && !activity.error && activity.rows.length === 0 ? (
        <MemberActivityEmpty />
      ) : null}

      {groups.length > 0 ? (
        <div className="px-5 pb-3">
          <ActivityTimeline
            actorOptionsById={actorOptionsById}
            formatContext={activityFormatContext}
            groups={groups}
            workspaceSlug={workspace.slug}
          />
        </div>
      ) : null}

      {activity.hasNextPage ? (
        <div className="flex justify-center px-5 py-3">
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={activity.loadingMore}
            onClick={activity.loadMore}
          >
            {activity.loadingMore
              ? t("common.loading")
              : t("members.activity.loadMore")}
          </Button>
        </div>
      ) : null}
    </div>
  );
};

const mergeEventOptions = (
  current: ReturnType<typeof getUniqueActivityEvents>,
  next: ReturnType<typeof getUniqueActivityEvents>,
): ReturnType<typeof getUniqueActivityEvents> => {
  const merged = new Map(current.map((event) => [event.id, event]));
  next.forEach((event) => {
    merged.set(event.id, event);
  });
  return [...merged.values()].sort((left, right) =>
    left.name.localeCompare(right.name),
  );
};
