import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { type ChangeEvent, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { useFileUpload } from "@/modules/files/api/use-file-upload";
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

  // Browsers re-focus the button that opened the native file dialog when the
  // dialog closes, and some treat that re-focus as keyboard focus — leaving a
  // lingering focus-visible ring that only clears on the next hover toggle.
  // Blur the trigger after both successful selection and cancel.
  const blurTrigger = () => triggerButtonRef.current?.blur();

  useEffect(() => {
    const input = fileInputRef.current;
    if (!input) return;
    input.addEventListener("cancel", blurTrigger);
    return () => input.removeEventListener("cancel", blurTrigger);
  }, []);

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
      <div className="flex w-full items-center gap-2 md:ml-auto md:max-w-75 md:justify-end">
        <input
          ref={fileInputRef}
          id={inputId}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          disabled={disabled}
          onChange={(event) => void handleFileChange(event)}
        />
        <Button
          ref={triggerButtonRef}
          type="button"
          variant="default"
          aria-label={t("workspaceSettings.identity.logo.changeLabel")}
          title={t("workspaceSettings.identity.logo.changeLabel")}
          disabled={disabled}
          onClick={() => fileInputRef.current?.click()}
          className="group relative size-11 overflow-hidden rounded-lg bg-brand p-0 text-settings-subtitle font-semibold tracking-normal text-primary-foreground transition-[box-shadow,transform] hover:bg-brand hover:ring-3 hover:ring-brand-soft focus-visible:ring-3 focus-visible:ring-brand-soft active:scale-[0.97]"
        >
          {workspace.logo?.url ? (
            <img
              src={workspace.logo.url}
              alt=""
              className="size-full object-cover"
              draggable={false}
            />
          ) : (
            <span className="transition-opacity group-hover:opacity-20 group-focus-visible:opacity-20">
              {deriveLogoMark(workspace.name)}
            </span>
          )}
          <span className="absolute inset-0 grid place-items-center bg-foreground/40 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            {busy ? (
              <Spinner aria-hidden="true" className="text-primary-foreground" />
            ) : (
              <PencilIcon
                aria-hidden="true"
                className="size-5 text-primary-foreground"
              />
            )}
          </span>
        </Button>
        {workspace.logo ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("workspaceSettings.identity.logo.actions.remove")}
            title={t("workspaceSettings.identity.logo.actions.remove")}
            disabled={disabled}
            onClick={() => setConfirmRemoveOpen(true)}
            className="size-9"
          >
            <Trash2Icon aria-hidden="true" className="size-4" />
          </Button>
        ) : null}
      </div>
      <Dialog
        open={confirmRemoveOpen}
        onOpenChange={(nextOpen) => {
          if (!linking) setConfirmRemoveOpen(nextOpen);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="gap-5 p-5 sm:max-w-md"
        >
          <DialogHeader className="gap-1.5">
            <DialogTitle className="text-sm leading-5 font-semibold">
              {t("workspaceSettings.identity.logo.removeConfirmDialog.title")}
            </DialogTitle>
            <DialogDescription className="text-xs leading-5 text-text-2">
              {t("workspaceSettings.identity.logo.removeConfirmDialog.body")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 border-t border-border-1 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={linking}
              onClick={() => setConfirmRemoveOpen(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={linking}
              onClick={() => void handleRemove()}
            >
              {linking ? <Spinner data-icon="inline-start" /> : null}
              {t("workspaceSettings.identity.logo.actions.remove")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

function deriveLogoMark(name: string): string {
  const compact = name.replace(/[^a-zA-Z0-9]/g, "");
  return (compact.slice(0, 2) || "?").toUpperCase();
}
