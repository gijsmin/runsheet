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
import { useRouter } from "@tanstack/react-router";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { type ChangeEvent, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { useSetEventImage } from "@/modules/events/api/use-set-event-image";
import { useFileUpload } from "@/modules/files/api/use-file-upload";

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
          aria-label={t("events.settings.general.identity.image.changeLabel")}
          title={t("events.settings.general.identity.image.changeLabel")}
          disabled={disabled}
          onClick={() => fileInputRef.current?.click()}
          className="group relative size-11 overflow-hidden rounded-lg bg-brand p-0 text-settings-subtitle font-semibold tracking-normal text-primary-foreground transition-[box-shadow,transform] hover:bg-brand hover:ring-3 hover:ring-brand-soft focus-visible:ring-3 focus-visible:ring-brand-soft active:scale-[0.97]"
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt=""
              className="size-full object-cover"
              draggable={false}
            />
          ) : (
            <span className="transition-opacity group-hover:opacity-20 group-focus-visible:opacity-20">
              {deriveImageMark(eventName)}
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
        {imageUrl ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("events.settings.general.identity.image.remove")}
            title={t("events.settings.general.identity.image.remove")}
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
            <DialogTitle className="text-sm font-semibold leading-5">
              {t("events.settings.general.identity.image.removeConfirm.title")}
            </DialogTitle>
            <DialogDescription className="text-xs leading-5 text-text-2">
              {t("events.settings.general.identity.image.removeConfirm.body")}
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
              {t("events.settings.general.identity.image.remove")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

function deriveImageMark(name: string): string {
  const compact = name.replace(/[^a-zA-Z0-9]/g, "");
  return (compact.slice(0, 2) || "?").toUpperCase();
}
