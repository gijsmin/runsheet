import { useTranslation } from "@runsheet/i18n";
import { type ChangeEvent, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { useFileInputTriggerBlur } from "@/lib/use-file-input-trigger-blur";
import { useFileUpload } from "@/modules/files/api/use-file-upload";
import { ImageUploadControl } from "@/modules/files/components/image-upload-control";
import { RemoveImageConfirmDialog } from "@/modules/files/components/remove-image-confirm-dialog";
import { getCompactImageMark } from "@/modules/files/lib/image-mark";
import { useSetWorkspaceLogo } from "@/modules/workspaces/settings/api/use-set-workspace-logo";
import type { WorkspaceSettingsRecord } from "@/modules/workspaces/settings/api/use-workspace-settings";

type WorkspaceLogoControlProps = {
  readOnly?: boolean | undefined;
  workspace: WorkspaceSettingsRecord;
};

export const WorkspaceLogoControl = ({
  readOnly,
  workspace,
}: WorkspaceLogoControlProps) => {
  const t = useTranslation();
  const inputId = useId();
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const { fetching: uploading, uploadFile } = useFileUpload();
  const { fetching: linking, setLogo } = useSetWorkspaceLogo(workspace.id);
  const canUpdate =
    readOnly !== true && workspace.permissions.includes("workspace.update");
  const busy = uploading || linking;
  const disabled = !canUpdate || busy;

  const blurTrigger = useFileInputTriggerBlur(fileInputRef, triggerButtonRef);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    blurTrigger();
    if (!file) return;

    try {
      const uploaded = await uploadFile({
        kind: "WORKSPACE_LOGO",
        workspaceId: workspace.id,
        file,
      });
      if (!uploaded) return;
      // graphcache normalizes the Workspace returned by setLogo, so every
      // consumer of `Workspace { id, logo }` re-renders automatically.
      await setLogo(uploaded.id);
    } catch {
      toast.error(t("workspaceSettings.errors.logoUploadFailed"));
    }
  };

  const handleRemove = async () => {
    try {
      await setLogo(null);
      setConfirmRemoveOpen(false);
    } catch {
      toast.error(t("workspaceSettings.errors.logoUploadFailed"));
    }
  };

  return (
    <>
      <ImageUploadControl
        inputId={inputId}
        fileInputRef={fileInputRef}
        triggerButtonRef={triggerButtonRef}
        imageUrl={workspace.logo?.url}
        fallbackMark={getCompactImageMark(workspace.name)}
        changeLabel={t("workspaceSettings.identity.logo.changeLabel")}
        removeLabel={t("workspaceSettings.identity.logo.actions.remove")}
        busy={busy}
        disabled={disabled}
        onFileChange={(event) => void handleFileChange(event)}
        onRemove={() => setConfirmRemoveOpen(true)}
      />
      <RemoveImageConfirmDialog
        open={confirmRemoveOpen}
        onOpenChange={(nextOpen) => {
          if (!linking) setConfirmRemoveOpen(nextOpen);
        }}
        linking={linking}
        title={t("workspaceSettings.identity.logo.removeConfirmDialog.title")}
        description={t(
          "workspaceSettings.identity.logo.removeConfirmDialog.body",
        )}
        cancelLabel={t("common.cancel")}
        removeLabel={t("workspaceSettings.identity.logo.actions.remove")}
        onCancel={() => setConfirmRemoveOpen(false)}
        onRemove={() => void handleRemove()}
      />
    </>
  );
};
