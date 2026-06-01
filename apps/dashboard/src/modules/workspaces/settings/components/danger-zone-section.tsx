import { useTranslation } from "@runsheet/i18n";
import {
  SettingsPanel,
  SettingsPanelGroup,
  SettingsPanelHeader,
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
  SettingsPanelTitle,
} from "@runsheet/ui/components/layout/settings-panel";
import { useRouter } from "@tanstack/react-router";
import { CrownIcon, DoorOpenIcon, PowerOffIcon } from "lucide-react";
import { useId, useState } from "react";
import { DangerActionButton } from "@/components/form/danger-action-button";
import { useViewer } from "@/modules/account/api/use-viewer";
import { useWorkspaceRoleOptions } from "@/modules/workspaces/access/api/use-workspace-role-options";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useWorkspaceMembers } from "@/modules/workspaces/members/api/use-workspace-members";
import { LeaveWorkspaceDialog } from "@/modules/workspaces/members/components/leave-workspace-dialog";
import { canLeaveWorkspace } from "@/modules/workspaces/members/lib/leave-workspace";
import {
  selectTransferOwnershipTargets,
  shouldShowWorkspaceSettingsTransferOwnership,
} from "@/modules/workspaces/members/lib/transfer-ownership";
import { DeactivateWorkspaceDialog } from "@/modules/workspaces/settings/components/deactivate-workspace-dialog";
import { TransferOwnershipSettingsDialog } from "@/modules/workspaces/settings/components/transfer-ownership-settings-dialog";

/** Danger zone actions for destructive workspace operations. */
export const DangerZoneSection = ({
  workspace,
}: {
  workspace: ActiveWorkspace;
}) => {
  const t = useTranslation();
  const router = useRouter();
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const leaveHelperId = useId();
  const transferHelperId = useId();
  const deactivateHelperId = useId();
  const { viewer } = useViewer();
  const transferVisible = shouldShowWorkspaceSettingsTransferOwnership(
    workspace.role?.key,
  );
  const callerIsOwner = transferVisible;
  const {
    members,
    fetching: fetchingOwnerCheck,
    error: ownerCheckError,
    refetch: refetchMembers,
  } = useWorkspaceMembers(callerIsOwner ? workspace.id : null);
  const workspaceRoles = useWorkspaceRoleOptions(
    transferVisible ? workspace.id : null,
  );
  const transferTargets = selectTransferOwnershipTargets(members, viewer?.id);
  const activeOwnerCount = members.filter(
    (member) => member.role.key === "owner" && member.status !== "REMOVED",
  ).length;
  const leaveDecision = canLeaveWorkspace({
    callerIsOwner,
    activeOwnerCount,
  });
  const ownerCheckPending =
    callerIsOwner && fetchingOwnerCheck && members.length === 0;
  const ownerCheckFailed = callerIsOwner && Boolean(ownerCheckError);
  const leaveDisabled =
    ownerCheckPending || ownerCheckFailed || !leaveDecision.enabled;
  const leaveDescription = ownerCheckPending
    ? t("workspaceSettings.dangerZone.leave.checkingOwners")
    : ownerCheckFailed
      ? t("workspaceSettings.dangerZone.leave.ownerCheckFailed")
      : !leaveDecision.enabled && leaveDecision.reason === "last-owner"
        ? t("workspaceSettings.dangerZone.leave.lastOwnerDisabled")
        : t("workspaceSettings.dangerZone.leave.helper");
  const transferLoading =
    (fetchingOwnerCheck && members.length === 0) ||
    (workspaceRoles.fetching && workspaceRoles.roles.length === 0);
  const transferDisabled =
    transferLoading ||
    Boolean(ownerCheckError) ||
    Boolean(workspaceRoles.error) ||
    transferTargets.length === 0;
  const transferDescription = transferLoading
    ? t("workspaceSettings.dangerZone.transfer.loading")
    : ownerCheckError
      ? t("workspaceSettings.dangerZone.transfer.memberLoadFailed")
      : workspaceRoles.error
        ? t("workspaceSettings.dangerZone.transfer.roleLoadFailed")
        : transferTargets.length === 0
          ? t("workspaceSettings.dangerZone.transfer.noEligibleTarget")
          : t("workspaceSettings.dangerZone.transfer.helper");
  const deactivateDisabled = !callerIsOwner;
  const deactivateDescription = callerIsOwner
    ? t("workspaceSettings.dangerZone.deactivate.helper")
    : t("workspaceSettings.dangerZone.deactivate.errors.forbidden");

  return (
    <SettingsPanel aria-labelledby="workspace-danger-zone-heading">
      <SettingsPanelHeader>
        <SettingsPanelTitle
          id="workspace-danger-zone-heading"
          className="text-status-red-fg"
        >
          {t("workspaceSettings.dangerZone.title")}
        </SettingsPanelTitle>
      </SettingsPanelHeader>

      <SettingsPanelGroup variant="danger">
        {transferVisible ? (
          <SettingsPanelRow>
            <SettingsPanelRowContent>
              <SettingsPanelRowLabel>
                {t("workspaceSettings.dangerZone.transfer.label")}
              </SettingsPanelRowLabel>
              <SettingsPanelRowDescription
                id={transferDisabled ? transferHelperId : undefined}
              >
                {transferDescription}
              </SettingsPanelRowDescription>
            </SettingsPanelRowContent>
            <SettingsPanelRowControl className="flex md:justify-end">
              <DangerActionButton
                icon={CrownIcon}
                label={t("workspaceSettings.dangerZone.transfer.button")}
                disabled={transferDisabled}
                describedBy={transferDisabled ? transferHelperId : undefined}
                onClick={() => setTransferOpen(true)}
              />
            </SettingsPanelRowControl>
          </SettingsPanelRow>
        ) : null}

        <SettingsPanelRow>
          <SettingsPanelRowContent>
            <SettingsPanelRowLabel>
              {t("workspaceSettings.dangerZone.leave.label")}
            </SettingsPanelRowLabel>
            <SettingsPanelRowDescription
              id={leaveDisabled ? leaveHelperId : undefined}
            >
              {leaveDescription}
            </SettingsPanelRowDescription>
          </SettingsPanelRowContent>
          <SettingsPanelRowControl className="flex md:justify-end">
            <DangerActionButton
              icon={DoorOpenIcon}
              label={t("workspaceSettings.dangerZone.leave.button")}
              disabled={leaveDisabled}
              describedBy={leaveDisabled ? leaveHelperId : undefined}
              onClick={() => setLeaveOpen(true)}
            />
          </SettingsPanelRowControl>
        </SettingsPanelRow>

        <SettingsPanelRow>
          <SettingsPanelRowContent>
            <SettingsPanelRowLabel>
              {t("workspaceSettings.dangerZone.deactivate.label")}
            </SettingsPanelRowLabel>
            <SettingsPanelRowDescription id={deactivateHelperId}>
              {deactivateDescription}
            </SettingsPanelRowDescription>
          </SettingsPanelRowContent>
          <SettingsPanelRowControl className="flex md:justify-end">
            <DangerActionButton
              icon={PowerOffIcon}
              label={t("workspaceSettings.dangerZone.deactivate.button")}
              disabled={deactivateDisabled}
              describedBy={deactivateHelperId}
              onClick={() => setDeactivateOpen(true)}
            />
          </SettingsPanelRowControl>
        </SettingsPanelRow>
      </SettingsPanelGroup>
      <LeaveWorkspaceDialog
        workspace={workspace}
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
      />
      {transferVisible ? (
        <TransferOwnershipSettingsDialog
          workspace={workspace}
          targets={transferTargets}
          roles={workspaceRoles.roles}
          open={transferOpen}
          onOpenChange={setTransferOpen}
          onSuccess={() => {
            refetchMembers();
            workspaceRoles.refetch();
          }}
        />
      ) : null}
      {callerIsOwner ? (
        <DeactivateWorkspaceDialog
          workspace={workspace}
          open={deactivateOpen}
          onOpenChange={setDeactivateOpen}
          onSuccess={(deactivated) => {
            router.history.replace(
              `/workspaces?deactivated=${encodeURIComponent(deactivated.slug)}`,
            );
          }}
        />
      ) : null}
    </SettingsPanel>
  );
};
