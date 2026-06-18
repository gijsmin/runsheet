import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Dialog } from "@runsheet/ui/components/ui/dialog";
import { XIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  DangerZone,
  DestructiveConfirmationDialogContent,
  DrawerSection,
  PropertyRows,
} from "@/components/drawer/drawer-section";
import { DrawerRoleCard } from "@/components/drawer/member-drawer-role-card";
import { isAppError } from "@/lib/app-error";
import { canInviteWorkspaceMembers } from "@/lib/permissions";
import { useEventRoleOptions } from "@/modules/workspaces/access/api/use-event-role-options";
import { useWorkspaceRoleOptions } from "@/modules/workspaces/access/api/use-workspace-role-options";
import { getAssignableWorkspaceRoles } from "@/modules/workspaces/access/lib/role-visibility";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useInviteWorkspaceMember } from "@/modules/workspaces/invitations/api/use-invite-workspace-member";
import { useRevokeWorkspaceInvitation } from "@/modules/workspaces/invitations/api/use-revoke-workspace-invitation";
import { DrawerInvitationEventAccess } from "@/modules/workspaces/invitations/components/invitation-detail-drawer/drawer-invitation-event-access";
import {
  buildGrantReplacementPayload,
  type GrantReplacementChange,
} from "@/modules/workspaces/invitations/lib/build-grant-replacement-payload";
import { filterNonStaleGrants } from "@/modules/workspaces/invitations/lib/classify-invitation-event-grant";
import {
  classifyInviteError,
  mapRevokeInvitationError,
} from "@/modules/workspaces/invitations/lib/invite-error-map";
import type { WorkspaceInvitationRow } from "@/modules/workspaces/members/api/use-workspace-members";
import { formatRelativeInviteTime } from "@/modules/workspaces/members/lib/format-invite";
import { getWorkspaceRoleDescription } from "@/modules/workspaces/roles/lib/role-display";

type PendingInvitationGrantInput = {
  eventId: string;
  roleId: string;
};

export const InvitationDetailsTab = ({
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

  // Drop stale grants (deleted/archived event, deleted role) before building the
  // full-replacement payload — re-submitting one would fail the entire resend.
  const currentInvitationGrants: readonly PendingInvitationGrantInput[] =
    filterNonStaleGrants(invitation.eventGrants);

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
              void revokeWorkspaceInvitation(invitation.id)
                .then(() => {
                  toast.success(t("members.revokeInvitation.success"));
                  setError(null);
                  setConfirmRevoke(false);
                  onRefetch();
                  onClose();
                })
                .catch((caught) => {
                  // A rejected revoke previously went unhandled; surface it and
                  // keep the dialog open (mirrors the resend path above).
                  const messageKey = mapRevokeInvitationError(
                    isAppError(caught) ? caught : null,
                  );
                  toast.error(t(messageKey));
                  setError(t(messageKey));
                });
            }}
          />
        </Dialog>
      </DangerZone>
    </div>
  );
};

const formatInviteeName = (user: {
  firstName?: string | null;
  lastName?: string | null;
  email: string;
}): string =>
  [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
  user.email;
