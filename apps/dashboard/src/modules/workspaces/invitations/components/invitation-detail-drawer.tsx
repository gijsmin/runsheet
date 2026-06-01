import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { Dialog } from "@runsheet/ui/components/ui/dialog";
import { XIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  DangerZone,
  DestructiveConfirmationDialogContent,
  DrawerSection,
  PropertyRows,
} from "@/components/drawer/drawer-section";
import { DrawerTabLink } from "@/components/drawer/drawer-tab-link";
import { MemberDrawerHeader } from "@/components/drawer/member-drawer-header";
import { DrawerRoleCard } from "@/components/drawer/member-drawer-role-card";
import { PendingInviteStatusBadge } from "@/components/drawer/member-drawer-status";
import { isAppError } from "@/lib/app-error";
import {
  canInviteWorkspaceMembers,
  canManageEventMembers,
} from "@/lib/permissions";
import { useEventsIndexQuery } from "@/modules/events/api/use-events-index-query";
import { DEFAULT_EVENT_LIST_SEARCH } from "@/modules/events/lib/event-list-search";
import { useEventRoleOptions } from "@/modules/workspaces/access/api/use-event-role-options";
import { useWorkspaceRoleOptions } from "@/modules/workspaces/access/api/use-workspace-role-options";
import { getAssignableWorkspaceRoles } from "@/modules/workspaces/access/lib/role-visibility";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useInviteWorkspaceMember } from "@/modules/workspaces/invitations/api/use-invite-workspace-member";
import { useRevokeWorkspaceInvitation } from "@/modules/workspaces/invitations/api/use-revoke-workspace-invitation";
import { InvitationEventAccessEditor } from "@/modules/workspaces/invitations/components/invitation-event-access-editor";
import {
  buildGrantReplacementPayload,
  type GrantReplacementChange,
} from "@/modules/workspaces/invitations/lib/build-grant-replacement-payload";
import { classifyInvitationEventGrant } from "@/modules/workspaces/invitations/lib/classify-invitation-event-grant";
import { classifyInviteError } from "@/modules/workspaces/invitations/lib/invite-error-map";
import type { WorkspaceInvitationRow } from "@/modules/workspaces/members/api/use-workspace-members";
import { formatRelativeInviteTime } from "@/modules/workspaces/members/lib/format-invite";
import { DEFAULT_MEMBER_LIST_FILTERS } from "@/modules/workspaces/members/lib/member-list-filtering";
import { getWorkspaceRoleDescription } from "@/modules/workspaces/roles/lib/role-display";

type PendingInvitationGrantInput = {
  eventId: string;
  roleId: string;
};

export const InvitationDrawerFrame = ({
  workspace,
  invitationId,
  activeTab,
  onClose,
  onInvitationReplaced,
  invitations,
  onRefetch,
}: {
  workspace: ActiveWorkspace;
  invitationId: string;
  activeTab: "details" | "activity";
  onClose: () => void;
  onInvitationReplaced: (invitationId: string) => void;
  invitations: readonly WorkspaceInvitationRow[];
  onRefetch: () => void;
}) => {
  const t = useTranslation();
  const [replacementInvitation, setReplacementInvitation] =
    useState<WorkspaceInvitationRow | null>(null);
  const serverInvitation = invitations.find(
    (candidate) => candidate.id === invitationId,
  );
  const invitation =
    serverInvitation ??
    (replacementInvitation?.id === invitationId ? replacementInvitation : null);

  useEffect(() => {
    if (serverInvitation) setReplacementInvitation(null);
  }, [serverInvitation]);

  return (
    <>
      <MemberDrawerHeader
        title={invitation?.email ?? t("members.drawer.invitationTitle")}
        email={invitation?.email}
        avatarSeed={invitation?.email ?? invitationId}
        status={<PendingInviteStatusBadge />}
        meta={
          invitation
            ? [
                t("members.drawer.invitedMeta", {
                  time: formatRelativeInviteTime(invitation.createdAt, t),
                }),
                t("members.drawer.joinedDash"),
              ]
            : []
        }
        onClose={onClose}
      />
      <div className="flex shrink-0 gap-5 border-border-1 border-b px-5">
        <DrawerTabLink
          active={activeTab === "details"}
          to="/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
          params={{
            workspaceSlug: workspace.slug,
            drawerSegment: "invitations",
            drawerDetailSegment: invitationId,
            drawerTabSegment: undefined,
          }}
          search={(current) => ({
            search: current.search ?? DEFAULT_MEMBER_LIST_FILTERS.search,
            roleId: current.roleId ?? DEFAULT_MEMBER_LIST_FILTERS.roleId,
            status: current.status ?? DEFAULT_MEMBER_LIST_FILTERS.status,
            eventAccess:
              current.eventAccess ?? DEFAULT_MEMBER_LIST_FILTERS.eventAccess,
            sort: readMemberListSortKey(current.sort),
            dir: readMemberListSortDirection(current.dir),
          })}
        >
          {t("members.drawer.details")}
        </DrawerTabLink>
        <DrawerTabLink
          active={activeTab === "activity"}
          to="/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
          params={{
            workspaceSlug: workspace.slug,
            drawerSegment: "invitations",
            drawerDetailSegment: invitationId,
            drawerTabSegment: "activity",
          }}
          search={(current) => ({
            search: current.search ?? DEFAULT_MEMBER_LIST_FILTERS.search,
            roleId: current.roleId ?? DEFAULT_MEMBER_LIST_FILTERS.roleId,
            status: current.status ?? DEFAULT_MEMBER_LIST_FILTERS.status,
            eventAccess:
              current.eventAccess ?? DEFAULT_MEMBER_LIST_FILTERS.eventAccess,
            sort: readMemberListSortKey(current.sort),
            dir: readMemberListSortDirection(current.dir),
          })}
        >
          {t("members.drawer.activity")}
        </DrawerTabLink>
      </div>
      <WorkspacePaneBody>
        {!invitation ? (
          <div className="p-5">
            <AlertMessage title={t("members.errors.invitationNotFound")}>
              {t("members.errors.generic")}
            </AlertMessage>
          </div>
        ) : activeTab === "activity" ? (
          <div className="p-5">
            <EmptyStateCard
              variant="panel"
              size="compact"
              title={t("members.activity.invitationEmpty")}
            />
          </div>
        ) : (
          <InvitationDetailsTab
            workspace={workspace}
            invitation={invitation}
            onClose={onClose}
            onRefetch={onRefetch}
            onInvitationReplaced={(nextInvitation) => {
              setReplacementInvitation(nextInvitation);
              onInvitationReplaced(nextInvitation.id);
            }}
          />
        )}
      </WorkspacePaneBody>
    </>
  );
};

const InvitationDetailsTab = ({
  workspace,
  invitation,
  onClose,
  onRefetch,
  onInvitationReplaced,
}: {
  workspace: ActiveWorkspace;
  invitation: WorkspaceInvitationRow;
  onClose: () => void;
  onRefetch: () => void;
  onInvitationReplaced: (invitation: WorkspaceInvitationRow) => void;
}) => {
  const t = useTranslation();
  const workspaceRoles = useWorkspaceRoleOptions(workspace.id);
  const eventRoles = useEventRoleOptions(workspace.id);
  const { inviteWorkspaceMember, fetching: resending } =
    useInviteWorkspaceMember(workspace.id);
  const { revokeWorkspaceInvitation, fetching: revoking } =
    useRevokeWorkspaceInvitation();
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canManageInvitations = canInviteWorkspaceMembers(workspace.permissions);
  const roleOptions = getAssignableWorkspaceRoles(
    workspaceRoles.roles,
    workspace.role?.key,
  );
  const selectedRole =
    roleOptions.find((role) => role.id === invitation.role.id) ??
    invitation.role;

  const currentInvitationGrants: readonly PendingInvitationGrantInput[] =
    invitation.eventGrants.map((grant) => ({
      eventId: grant.event.id,
      roleId: grant.role.id,
    }));

  const replaceInvitation = (input: {
    roleId?: string;
    eventGrants?: readonly PendingInvitationGrantInput[];
    successMessage: string;
  }) =>
    inviteWorkspaceMember({
      email: invitation.email,
      roleId: input.roleId ?? invitation.role.id,
      eventGrants: [...(input.eventGrants ?? currentInvitationGrants)],
    })
      .then((payload) => {
        if (!payload) {
          throw new Error("inviteWorkspaceMember returned no payload");
        }
        toast.success(input.successMessage);
        setError(null);
        onRefetch();
        onInvitationReplaced(payload.invitation);
      })
      .catch((caught) => {
        // Preserve the currently displayed grants on failure so the user can
        // retry. Surface the mapped error key via the shared classifier.
        const appError = isAppError(caught) ? caught : null;
        const classification = classifyInviteError(appError);
        const messageKey =
          classification.level === "row"
            ? "members.errors.generic"
            : classification.key;
        toast.error(t(messageKey));
        setError(t(messageKey));
      });

  const submitGrantChange = (change: GrantReplacementChange) => {
    const nextGrants = buildGrantReplacementPayload({
      currentGrants: currentInvitationGrants,
      change,
    });
    void replaceInvitation({
      eventGrants: nextGrants,
      successMessage: t("members.invite.updated"),
    });
  };

  return (
    <div className="pb-6">
      <DrawerSection>
        <PropertyRows
          rows={[
            {
              label: t("members.drawer.invitedBy"),
              value: formatInviteeName(invitation.invitedBy),
            },
            {
              label: t("members.drawer.lastInviteSent"),
              value: formatRelativeInviteTime(invitation.createdAt, t),
            },
          ]}
        />
      </DrawerSection>
      <DrawerSection title={t("members.workspaceRole.title")}>
        <DrawerRoleCard
          role={selectedRole}
          roles={roleOptions}
          disabled={!canManageInvitations || resending}
          busy={resending}
          description={getWorkspaceRoleDescription(selectedRole, t)}
          onRoleChange={(roleId) => {
            if (roleId === invitation.role.id) return;
            void replaceInvitation({
              roleId,
              successMessage: t("members.invite.updated"),
            });
          }}
        />
      </DrawerSection>
      <DrawerInvitationEventAccess
        workspace={workspace}
        invitation={invitation}
        eventRoles={eventRoles.roles}
        canManageInvitations={canManageInvitations}
        busy={resending}
        onChange={submitGrantChange}
      />
      <DangerZone
        description={t("members.revokeInvitation.dangerDescription")}
        error={error}
        button={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1 border-destructive/20 bg-destructive/5 text-destructive hover:bg-destructive/10"
            disabled={!canManageInvitations || revoking}
            onClick={() => setConfirmRevoke(true)}
          >
            <XIcon className="size-3.5" aria-hidden="true" />
            {t("members.revokeInvitation.cancelButton")}
          </Button>
        }
      >
        <Dialog open={confirmRevoke} onOpenChange={setConfirmRevoke}>
          <DestructiveConfirmationDialogContent
            title={t("members.revokeInvitation.title")}
            description={
              <>
                {t("members.revokeInvitation.descriptionPrefix")}{" "}
                <strong className="font-semibold text-foreground">
                  {invitation.email}
                </strong>{" "}
                {t("members.revokeInvitation.descriptionSuffix")}
              </>
            }
            entity={{
              name: invitation.email,
              email: invitation.email,
              seed: invitation.email,
            }}
            confirmLabel={t("members.revokeInvitation.confirm")}
            confirmDisabled={revoking}
            onConfirm={() => {
              void revokeWorkspaceInvitation(invitation.id).then(() => {
                toast.success(t("members.revokeInvitation.success"));
                setConfirmRevoke(false);
                onRefetch();
                onClose();
              });
            }}
          />
        </Dialog>
      </DangerZone>
    </div>
  );
};

const DrawerInvitationEventAccess = ({
  workspace,
  invitation,
  eventRoles,
  canManageInvitations,
  busy,
  onChange,
}: {
  workspace: ActiveWorkspace;
  invitation: WorkspaceInvitationRow;
  eventRoles: readonly { id: string; name: string }[];
  canManageInvitations: boolean;
  busy: boolean;
  onChange: (change: GrantReplacementChange) => void;
}) => {
  const events = useEventsIndexQuery({
    workspaceSlug: workspace.slug,
    search: DEFAULT_EVENT_LIST_SEARCH,
    pageSize: 100,
  });
  const workspaceWideEventManager = canManageEventMembers(
    workspace.permissions,
  );
  const eventRowsById = useMemo(
    () => new Map(events.rows.map((event) => [event.id, event])),
    [events.rows],
  );
  const canManageEvent = (targetEventId: string): boolean =>
    workspaceWideEventManager ||
    canManageEventMembers(eventRowsById.get(targetEventId)?.permissions ?? []);

  const availableEvents = events.rows
    .filter(
      (event) =>
        canManageInvitations &&
        canManageEvent(event.id) &&
        event.status !== "ARCHIVED",
    )
    .map((event) => ({
      id: event.id,
      name: event.name,
      dates: event.dates,
    }));

  const rows = invitation.eventGrants.map((grant) => ({
    event: {
      id: grant.event.id,
      name: grant.event.name,
      status: grant.event.status,
      dates: grant.event.dates,
    },
    role: {
      id: grant.role.id,
      name: grant.role.name,
      isDeleted: grant.role.isDeleted ?? undefined,
    },
  }));

  return (
    <InvitationEventAccessEditor
      mode={{
        kind: "drawer",
        onAddGrant: (grant) => onChange({ kind: "add", grant }),
        onRemoveGrant: ({ eventId, roleId }) =>
          onChange({ kind: "remove", eventId, roleId }),
        onChangeRole: ({ eventId, currentRoleId, nextRoleId }) =>
          onChange({
            kind: "updateRole",
            eventId,
            currentRoleId,
            nextRoleId,
          }),
      }}
      rows={rows}
      availableEvents={availableEvents}
      eventRoles={eventRoles}
      canManageInvitations={canManageInvitations}
      canManageEvent={canManageEvent}
      busy={busy}
      eventPagination={{
        hasMore: events.hasNextPage,
        loading: events.isLoadingMore,
        onLoadMore: () => void events.loadMore(),
      }}
      allEventsBranch={invitation.eventAccessSummary.allEvents}
      classifyRow={(row) => classifyInvitationEventGrant(row)}
    />
  );
};

const readMemberListSortKey = (value: unknown) =>
  value === "member" || value === "role"
    ? value
    : DEFAULT_MEMBER_LIST_FILTERS.sort;

const readMemberListSortDirection = (value: unknown) =>
  value === "asc" || value === "desc" ? value : DEFAULT_MEMBER_LIST_FILTERS.dir;

const formatInviteeName = (user: {
  firstName?: string | null;
  lastName?: string | null;
  email: string;
}): string =>
  [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
  user.email;
