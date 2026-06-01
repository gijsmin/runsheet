import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CompactSelect } from "@/components/drawer/drawer-section";
import { extractAppError, isAppError } from "@/lib/app-error";
import { useTransferWorkspaceOwnership } from "@/modules/workspaces/members/api/use-transfer-workspace-ownership";
import type { WorkspaceMemberDetail } from "@/modules/workspaces/members/api/use-workspace-members";
import { mapTransferOwnershipError } from "@/modules/workspaces/members/lib/member-error-map";
import { formatUserName } from "@/modules/workspaces/members/lib/member-row-model";
import {
  buildTransferOwnershipPayload,
  isEligibleDemoteRole,
  selectDefaultDemoteRole,
  type TransferOwnershipRole,
} from "@/modules/workspaces/members/lib/transfer-ownership";

type TransferOwnershipSettingsDialogProps = {
  workspace: {
    id: string;
    name: string;
  };
  targets: readonly WorkspaceMemberDetail[];
  roles: readonly TransferOwnershipRole[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
};

/** Settings-surface dialog for transferring workspace ownership. */
export const TransferOwnershipSettingsDialog = ({
  workspace,
  targets,
  roles,
  open,
  onOpenChange,
  onSuccess,
}: TransferOwnershipSettingsDialogProps) => {
  const t = useTranslation();
  const { transferWorkspaceOwnership, fetching } =
    useTransferWorkspaceOwnership();
  const [selectedTargetId, setSelectedTargetId] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const eligibleRoles = useMemo(
    () => roles.filter(isEligibleDemoteRole),
    [roles],
  );
  const defaultRole = useMemo(() => selectDefaultDemoteRole(roles), [roles]);
  const selectedTarget =
    targets.find((target) => target.id === selectedTargetId) ??
    targets[0] ??
    null;
  const selectedRole =
    eligibleRoles.find((role) => role.id === selectedRoleId) ??
    defaultRole ??
    null;
  const targetOptions = useMemo(
    () =>
      targets.map((target) => ({
        id: target.id,
        name: formatUserName(target.user),
      })),
    [targets],
  );
  const payload = selectedTarget
    ? buildTransferOwnershipPayload({
        workspaceId: workspace.id,
        targetMembershipId: selectedTarget.id,
        demoteCallerToRole: selectedRole,
      })
    : null;
  const targetName = selectedTarget ? formatUserName(selectedTarget.user) : "";

  useEffect(() => {
    if (!open) return;
    if (!selectedTarget || selectedTarget.id !== selectedTargetId) {
      setSelectedTargetId(targets[0]?.id ?? "");
    }
    if (!selectedRole || selectedRole.id !== selectedRoleId) {
      setSelectedRoleId(defaultRole?.id ?? "");
    }
  }, [
    defaultRole,
    open,
    selectedRole,
    selectedRoleId,
    selectedTarget,
    selectedTargetId,
    targets,
  ]);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen);
        if (!nextOpen) setError(null);
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="gap-0 overflow-hidden rounded-[11px] p-0 shadow-xl sm:max-w-[440px]"
      >
        <DialogHeader className="px-[18px] pt-4 pb-2">
          <DialogTitle className="text-sm leading-5 font-semibold">
            {t("workspaceSettings.dangerZone.transfer.dialog.title")}
          </DialogTitle>
        </DialogHeader>
        {selectedTarget && selectedRole ? (
          <DialogDescription className="px-[18px] pb-3.5 text-xs leading-[1.55] text-text-2">
            {t("members.detail.transferOwnership.dialog.body", {
              roleName: selectedRole.name,
              targetName,
              workspaceName: workspace.name,
            })}
          </DialogDescription>
        ) : null}
        <div className="px-[18px] pb-4">
          <FieldGroup className="gap-3">
            <Field>
              <FieldLabel>
                {t("workspaceSettings.dangerZone.transfer.dialog.targetLabel")}
              </FieldLabel>
              <CompactSelect
                ariaLabel={t(
                  "workspaceSettings.dangerZone.transfer.dialog.targetLabel",
                )}
                value={selectedTarget?.id ?? ""}
                valueLabel={
                  selectedTarget
                    ? targetName
                    : t(
                        "workspaceSettings.dangerZone.transfer.dialog.noEligibleTarget",
                      )
                }
                options={targetOptions}
                disabled={targets.length === 0 || fetching}
                className="w-full"
                onValueChange={setSelectedTargetId}
              />
            </Field>
            <Field>
              <FieldLabel>
                {t("members.detail.transferOwnership.dialog.demoteLabel")}
              </FieldLabel>
              <CompactSelect
                ariaLabel={t(
                  "members.detail.transferOwnership.dialog.demoteLabel",
                )}
                value={selectedRole?.id ?? ""}
                valueLabel={
                  selectedRole?.name ??
                  t("members.detail.transferOwnership.dialog.noEligibleRole")
                }
                options={eligibleRoles}
                disabled={eligibleRoles.length === 0 || fetching}
                className="w-full"
                onValueChange={setSelectedRoleId}
              />
            </Field>
          </FieldGroup>
          {targets.length === 0 ? (
            <AlertMessage className="mt-3" tone="warning">
              {t(
                "workspaceSettings.dangerZone.transfer.dialog.noEligibleTarget",
              )}
            </AlertMessage>
          ) : null}
          {eligibleRoles.length === 0 ? (
            <AlertMessage className="mt-3" tone="warning">
              {t("members.detail.transferOwnership.dialog.noEligibleRole")}
            </AlertMessage>
          ) : null}
          {error ? (
            <p className="mt-3 text-sm text-destructive">{error}</p>
          ) : null}
        </div>
        <DialogFooter className="border-border-1 border-t bg-surface-2 px-3.5 py-2.5 sm:flex-row sm:justify-end">
          <DialogClose
            render={
              <Button
                type="button"
                variant="outline"
                className="h-8 px-3 text-xs"
                autoFocus
              />
            }
          >
            {t("common.cancel")}
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            className="h-8 bg-destructive px-3 text-xs text-white hover:bg-destructive/90"
            disabled={!payload || fetching}
            onClick={() => {
              if (!payload) return;
              void transferWorkspaceOwnership(payload)
                .then(() => {
                  toast.success(t("members.detail.transferOwnership.success"));
                  setError(null);
                  onOpenChange(false);
                  onSuccess();
                })
                .catch((caught) => {
                  const appError = isAppError(caught)
                    ? caught
                    : extractAppError(caught);
                  const message = t(mapTransferOwnershipError(appError));
                  setError(message);
                  toast.error(message);
                });
            }}
          >
            {t("members.detail.transferOwnership.dialog.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
