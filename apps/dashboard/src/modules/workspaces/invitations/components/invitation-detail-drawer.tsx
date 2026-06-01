import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { useEffect, useState } from "react";
import { MemberDrawerHeader } from "@/components/drawer/member-drawer-header";
import { PendingInviteStatusBadge } from "@/components/drawer/member-drawer-status";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { InvitationDetailsTab } from "@/modules/workspaces/invitations/components/invitation-detail-drawer/invitation-details-tab";
import { InvitationDrawerTabs } from "@/modules/workspaces/invitations/components/invitation-detail-drawer/invitation-drawer-tabs";
import type { WorkspaceInvitationRow } from "@/modules/workspaces/members/api/use-workspace-members";
import { formatRelativeInviteTime } from "@/modules/workspaces/members/lib/format-invite";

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
      <InvitationDrawerTabs
        activeTab={activeTab}
        invitationId={invitationId}
        workspaceSlug={workspace.slug}
      />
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
