import { useTranslation } from "@runsheet/i18n";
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
import { type ChangeEvent, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { useSetUserAvatar } from "@/modules/account/api/use-set-user-avatar";
import { useViewer, type Viewer } from "@/modules/account/api/use-viewer";
import { RemoveAvatarConfirmDialog } from "@/modules/account/components/remove-avatar-confirm-dialog";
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
 * Avatar attach / replace / remove. Reuses the 0004 file flow:
 * `createFileUpload` → presigned PUT → `completeFileUpload` →
 * `setUserAvatar(fileId | null)`. Enforces the 4 MB / image-MIME
 * ceiling client-side so the helper copy is true; backend defends in
 * depth at 5 MB + magic-byte detection.
 */
export const AvatarControl = ({ viewer }: AvatarControlProps) => {
  const t = useTranslation();
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const { fetching: uploading, uploadFile } = useFileUpload();
  const { fetching: linking, setAvatar } = useSetUserAvatar();
  const { refetch } = useViewer();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const busy = uploading || linking;
  const displayName = getDisplayName(viewer);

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
        id={inputId}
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
      <RemoveAvatarConfirmDialog
        open={confirmOpen}
        isSubmitting={linking}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleRemoveConfirm()}
      />
    </div>
  );
};

const getDisplayName = (viewer: Viewer): string => {
  const fullName = [viewer.firstName, viewer.lastName]
    .filter(Boolean)
    .join(" ");
  return fullName || viewer.email;
};
