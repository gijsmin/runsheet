import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import { useState } from "react";
import { toast } from "sonner";
import { coerceAppError } from "@/lib/app-error";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useDeactivateWorkspace } from "@/modules/workspaces/settings/api/use-deactivate-workspace";
import { isWorkspaceDeactivateConfirmationValid } from "@/modules/workspaces/settings/lib/deactivate-workspace-confirmation";
import {
  isDeactivateWorkspaceSuccessError,
  mapDeactivateWorkspaceError,
} from "@/modules/workspaces/settings/lib/workspace-lifecycle-error-map";

type DeactivateWorkspaceDialogProps = {
  workspace: Pick<ActiveWorkspace, "id" | "name" | "slug">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (workspace: { name: string; slug: string }) => void;
};

/** Single-step typed-name confirmation for workspace deactivation. */
export const DeactivateWorkspaceDialog = ({
  workspace,
  open,
  onOpenChange,
  onSuccess,
}: DeactivateWorkspaceDialogProps) => {
  const t = useTranslation();
  const { deactivateWorkspace, fetching, refreshBootstrap } =
    useDeactivateWorkspace();
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputId = "deactivate-workspace-confirmation";
  const helperId = "deactivate-workspace-confirmation-helper";
  const valid = isWorkspaceDeactivateConfirmationValid(
    workspace.name,
    confirmation,
  );

  const reset = () => {
    setConfirmation("");
    setError(null);
  };

  const handleConfirm = async () => {
    if (!valid || fetching) return;
    try {
      const payload = await deactivateWorkspace(workspace.id);
      const nextWorkspace = payload?.workspace ?? workspace;
      toast.success(
        t("workspaceSettings.dangerZone.deactivate.success", {
          workspaceName: nextWorkspace.name,
        }),
      );
      reset();
      onOpenChange(false);
      onSuccess(nextWorkspace);
    } catch (caught) {
      const appError = coerceAppError(caught);
      if (isDeactivateWorkspaceSuccessError(appError)) {
        await refreshBootstrap();
        toast.success(
          t("workspaceSettings.dangerZone.deactivate.success", {
            workspaceName: workspace.name,
          }),
        );
        reset();
        onOpenChange(false);
        onSuccess(workspace);
        return;
      }
      const message = t(mapDeactivateWorkspaceError(appError));
      if (appError?.code === "FORBIDDEN" || appError?.code === "NOT_FOUND") {
        reset();
        onOpenChange(false);
        toast.error(message);
        return;
      }
      setError(message);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen);
        if (!nextOpen) reset();
      }}
      title={t("workspaceSettings.dangerZone.deactivate.dialog.title")}
      description={t("workspaceSettings.dangerZone.deactivate.dialog.body", {
        workspaceName: workspace.name,
      })}
      tone="destructive"
      cancelLabel={t("common.cancel")}
      confirmLabel={t("workspaceSettings.dangerZone.deactivate.button")}
      confirmingLabel={t(
        "workspaceSettings.dangerZone.deactivate.deactivating",
      )}
      confirming={fetching}
      confirmDisabled={!valid}
      onConfirm={() => void handleConfirm()}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={inputId} className="text-xs">
          {t("workspaceSettings.dangerZone.deactivate.dialog.confirmLabel", {
            workspaceName: workspace.name,
          })}
        </Label>
        <Input
          id={inputId}
          value={confirmation}
          size="sm"
          autoComplete="off"
          aria-describedby={helperId}
          aria-invalid={confirmation.length > 0 && !valid}
          onChange={(event) => setConfirmation(event.currentTarget.value)}
        />
        <p id={helperId} className="text-xs leading-5 text-text-3">
          {t("workspaceSettings.dangerZone.deactivate.dialog.helper")}
        </p>
        {error ? (
          <p className="text-xs leading-5 text-destructive">{error}</p>
        ) : null}
      </div>
    </ConfirmDialog>
  );
};
