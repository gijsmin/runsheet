import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  getAvatarInitials,
} from "@runsheet/ui/components/ui/avatar";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { seedToColors } from "@runsheet/ui/lib/seed";
import { UploadIcon } from "lucide-react";
import { type ChangeEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { formatUserName } from "@/lib/format-user-name";
import { useFileInputTriggerBlur } from "@/lib/use-file-input-trigger-blur";
import { useSetUserAvatar } from "@/modules/account/api/use-set-user-avatar";
import { useViewer, type Viewer } from "@/modules/account/api/use-viewer";
import {
  AVATAR_MAX_BYTES,
  isAllowedAvatarFile,
  isWithinAvatarSize,
} from "@/modules/account/lib/avatar-file-validation";
import { useFileUpload } from "@/modules/files/api/use-file-upload";

type AvatarControlProps = {
  viewer: Viewer;
};

/**
 * Avatar attach / replace / remove. Reuses the file upload flow:
 * `createFileUpload` → presigned PUT → `completeFileUpload` →
 * `setUserAvatar(fileId | null)`. Enforces the image-MIME + size ceiling
 * client-side; backend defends in depth via magic-byte detection.
 */
export const AvatarControl = ({ viewer }: AvatarControlProps) => {
  const t = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const { fetching: uploading, uploadFile } = useFileUpload();
  const { fetching: linking, setAvatar } = useSetUserAvatar();
  const { refetch } = useViewer();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const busy = uploading || linking;
  const displayName = formatUserName(viewer);

  const blurTrigger = useFileInputTriggerBlur(fileInputRef, triggerButtonRef);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    blurTrigger();
    if (!file) return;

    if (!isAllowedAvatarFile(file)) {
      toast.error(t("account.errors.avatarUploadFailed"));
      return;
    }
    if (!isWithinAvatarSize(file, AVATAR_MAX_BYTES)) {
      toast.error(t("account.errors.avatarTooLarge"));
      return;
    }

    try {
      const uploaded = await uploadFile({ kind: "USER_AVATAR", file });
      if (!uploaded) return;
      await setAvatar(uploaded.id);
      await refetch({ requestPolicy: "network-only" });
    } catch {
      toast.error(t("account.errors.avatarUploadFailed"));
    }
  };

  const handleRemoveConfirm = async () => {
    setConfirmOpen(false);
    try {
      await setAvatar(null);
      await refetch({ requestPolicy: "network-only" });
    } catch {
      toast.error(t("account.errors.avatarUploadFailed"));
    }
  };

  return (
    <div className="flex items-center gap-5">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        disabled={busy}
        onChange={(event) => void handleFileChange(event)}
      />
      <Avatar role="img" aria-label={displayName} size="xl">
        <AvatarImage src={viewer.avatar?.url ?? undefined} alt="" />
        <AvatarFallback style={seedToColors(viewer.id)}>
          {getAvatarInitials(displayName)}
        </AvatarFallback>
      </Avatar>
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Button
            ref={triggerButtonRef}
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <UploadIcon aria-hidden="true" className="size-3.5" />
            )}
            {t("account.profile.avatar.uploadButton")}
          </Button>
          {viewer.avatar ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => setConfirmOpen(true)}
            >
              {t("account.profile.avatar.removeButton")}
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          {t("account.profile.avatar.helper")}
        </p>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(next) => {
          if (!next) setConfirmOpen(false);
        }}
        title={t("account.profile.avatar.removeConfirm.title")}
        description={t("account.profile.avatar.removeConfirm.body")}
        cancelLabel={t("common.cancel")}
        confirmLabel={t("account.profile.avatar.removeConfirm.confirm")}
        confirming={linking}
        onConfirm={() => void handleRemoveConfirm()}
      />
    </div>
  );
};
