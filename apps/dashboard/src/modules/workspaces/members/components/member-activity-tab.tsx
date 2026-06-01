import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@runsheet/ui/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@runsheet/ui/components/ui/select";
import { CalendarIcon, ClockIcon, FilterIcon, SearchIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { canViewWorkspaceRoles } from "@/lib/permissions";
import type { ActorOption } from "@/modules/workspaces/activity/components/activity-row";
import { ActivityTimeline } from "@/modules/workspaces/activity/components/activity-timeline";
import {
  type ActivityFormatContext,
  activityTypeLabel,
} from "@/modules/workspaces/activity/lib/activity-feed";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import {
  useWorkspaceMemberActivity,
  type WorkspaceMemberActivityFilter,
  type WorkspaceMemberActivityNode,
} from "@/modules/workspaces/members/api/use-workspace-member-activity";
import type {
  WorkspaceInvitationRow,
  WorkspaceMemberDetail,
} from "@/modules/workspaces/members/api/use-workspace-members";
import {
  getUniqueActivityEvents,
  groupMemberActivityRows,
} from "@/modules/workspaces/members/lib/member-activity";
import { formatUserName } from "@/modules/workspaces/members/lib/member-row-model";
import { useRoles } from "@/modules/workspaces/roles/api/use-roles";

const ACTIVITY_TYPES = [
  "workspace.member_invited",
  "workspace.invitation_revoked",
  "workspace.member_joined",
  "workspace.member_role_changed",
  "workspace.member_removed",
  "workspace.member_left",
  "workspace.ownership_transferred",
  "event.membership_granted",
  "event.membership_revoked",
] as const;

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
    () => buildActorOptions(members, activity.rows, t),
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
      <div className="flex items-center gap-1.5 px-5 py-2">
        <InputGroup size="sm" className="min-w-0 flex-1">
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            value={search}
            placeholder={t("members.activity.searchPlaceholder")}
            aria-label={t("members.activity.searchLabel")}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />
        </InputGroup>
        <ActivityFilterChip
          ariaLabel={t("members.activity.eventFilter")}
          label={t("members.activity.eventFilter")}
          icon={<CalendarIcon aria-hidden="true" />}
          value={eventId}
          onValueChange={setEventId}
        >
          <SelectItem value="all">{t("members.activity.allEvents")}</SelectItem>
          {eventOptions.map((event) => (
            <SelectItem key={event.id} value={event.id}>
              {event.name}
            </SelectItem>
          ))}
        </ActivityFilterChip>
        <ActivityFilterChip
          ariaLabel={t("members.activity.typeFilter")}
          label={t("members.activity.typeFilter")}
          icon={<FilterIcon aria-hidden="true" />}
          value={type}
          onValueChange={setType}
        >
          <SelectItem value="all">{t("members.activity.allTypes")}</SelectItem>
          {ACTIVITY_TYPES.map((activityType) => (
            <SelectItem key={activityType} value={activityType}>
              {activityTypeLabel(activityType)}
            </SelectItem>
          ))}
        </ActivityFilterChip>
      </div>

      {activity.error ? (
        <div className="px-5 pt-1 pb-3">
          <AlertMessage title={t("members.activity.errorTitle")}>
            {t("members.errors.generic")}
          </AlertMessage>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={activity.refetch}
          >
            {t("members.list.retry")}
          </Button>
        </div>
      ) : null}

      {activity.fetching && activity.rows.length === 0 ? (
        <ActivitySkeleton />
      ) : null}

      {!activity.fetching && !activity.error && activity.rows.length === 0 ? (
        <ActivityEmpty />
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

const ActivityFilterChip = ({
  ariaLabel,
  label,
  icon,
  value,
  onValueChange,
  children,
}: {
  ariaLabel: string;
  label: string;
  icon: ReactNode;
  value: string;
  onValueChange: (value: string) => void;
  children: ReactNode;
}) => (
  <Select
    value={value}
    onValueChange={(nextValue) => {
      if (nextValue !== null) onValueChange(nextValue);
    }}
  >
    <SelectTrigger size="sm" aria-label={ariaLabel}>
      {icon}
      <span>{label}</span>
    </SelectTrigger>
    <SelectContent
      align="end"
      alignItemWithTrigger={false}
      className="w-max min-w-(--anchor-width) max-w-[calc(100vw-2rem)]"
    >
      {children}
    </SelectContent>
  </Select>
);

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

const ActivityEmpty = () => {
  const t = useTranslation();
  return (
    <div className="flex flex-col items-center px-5 py-14 text-center">
      <div className="mb-3 flex size-11 items-center justify-center rounded-[10px] border border-border-2 bg-surface-2 text-text-2">
        <ClockIcon className="size-4" aria-hidden="true" />
      </div>
      <p className="text-xs text-text-3">{t("members.activity.empty")}</p>
    </div>
  );
};

const MEMBER_ACTIVITY_SKELETON_KEYS = ["a", "b", "c", "d"] as const;

const ActivitySkeleton = () => (
  <div className="flex flex-col">
    {MEMBER_ACTIVITY_SKELETON_KEYS.map((key) => (
      <div
        key={key}
        className="grid grid-cols-[14px_minmax(0,1fr)_auto] items-center gap-2.5 border-border-1 border-b px-5 py-2"
      >
        <span className="size-2.5 animate-pulse rounded-sm bg-muted" />
        <div className="space-y-1.5">
          <span className="block h-2 w-3/4 animate-pulse rounded bg-muted" />
          <span className="block h-2 w-2/5 animate-pulse rounded bg-muted" />
        </div>
        <span className="block h-2 w-8 animate-pulse rounded bg-muted" />
      </div>
    ))}
  </div>
);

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
  rows: readonly WorkspaceMemberActivityNode[],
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
  row: WorkspaceMemberActivityNode,
  t: ReturnType<typeof useTranslation>,
): string => {
  if (row.actorLabel) return row.actorLabel;
  if (row.actorUser) return formatUserName(row.actorUser);
  return row.actorType === "system"
    ? t("activity.actor.system")
    : t("activity.actor.unknown");
};
