import { useTranslation } from "@runsheet/i18n";
import { useRouter } from "@tanstack/react-router";
import { type ChangeEvent, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { useFileInputTriggerBlur } from "@/lib/use-file-input-trigger-blur";
import { useSetEventImage } from "@/modules/events/api/use-set-event-image";
import { useFileUpload } from "@/modules/files/api/use-file-upload";
import { ImageUploadControl } from "@/modules/files/components/image-upload-control";
import { RemoveImageConfirmDialog } from "@/modules/files/components/remove-image-confirm-dialog";
import { getCompactImageMark } from "@/modules/files/lib/image-mark";

type EventImageControlProps = {
  eventId: string;
  eventName: string;
  imageUrl?: string | null | undefined;
  readOnly?: boolean | undefined;
};

/** Upload / replace / remove control for an existing event's image (Settings → General). */
export const EventImageControl = ({
  eventId,
  eventName,
  imageUrl,
  readOnly,
}: EventImageControlProps) => {
  const t = useTranslation();
  const router = useRouter();
  const inputId = useId();
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const { fetching: uploading, uploadFile } = useFileUpload();
  const { fetching: linking, setImage } = useSetEventImage(eventId);
  const busy = uploading || linking;
  const disabled = readOnly === true || busy;

  const blurTrigger = useFileInputTriggerBlur(fileInputRef, triggerButtonRef);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    blurTrigger();
    if (!file) return;

    try {
      const uploaded = await uploadFile({ kind: "EVENT_IMAGE", eventId, file });
      if (!uploaded) return;
      await setImage(uploaded.id);
      await router.invalidate();
    } catch {
      toast.error(t("events.settings.general.errors.imageUploadFailed"));
    }
  };

  const handleRemove = async () => {
    try {
      await setImage(null);
      await router.invalidate();
      setConfirmRemoveOpen(false);
    } catch {
      toast.error(t("events.settings.general.errors.imageUploadFailed"));
    }
  };

  return (
    <>
      <ImageUploadControl
        inputId={inputId}
        fileInputRef={fileInputRef}
        triggerButtonRef={triggerButtonRef}
        imageUrl={imageUrl}
        fallbackMark={getCompactImageMark(eventName)}
        changeLabel={t("events.settings.general.identity.image.changeLabel")}
        removeLabel={t("events.settings.general.identity.image.remove")}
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
        title={t("events.settings.general.identity.image.removeConfirm.title")}
        description={t(
          "events.settings.general.identity.image.removeConfirm.body",
        )}
        cancelLabel={t("common.cancel")}
        removeLabel={t("events.settings.general.identity.image.remove")}
        onCancel={() => setConfirmRemoveOpen(false)}
        onRemove={() => void handleRemove()}
      />
    </>
  );
};
