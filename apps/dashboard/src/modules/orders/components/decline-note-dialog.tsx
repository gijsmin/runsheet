import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Label } from "@runsheet/ui/components/ui/label";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { useEffect, useId, useState } from "react";

/**
 * Shared decline dialog for review rows (attendees + item requests, spec 0032
 * D12): captures an optional reviewer note shown beside the row and in the
 * portal. The note is passed through to the decline mutation only.
 */
export const DeclineNoteDialog = ({
  open,
  onOpenChange,
  busy,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  busy: boolean;
  onConfirm: (note: string | undefined) => void;
}) => {
  const t = useTranslation();
  const noteId = useId();
  const [note, setNote] = useState("");

  // Clear the draft whenever the dialog opens for a new row.
  useEffect(() => {
    if (open) setNote("");
  }, [open]);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("orders.review.declineNoteTitle")}
      description={t("orders.review.declineNoteDescription")}
      confirmLabel={t("orders.review.confirmDecline")}
      cancelLabel={t("orders.dialogs.cancel")}
      tone="destructive"
      confirming={busy}
      onConfirm={() => {
        const trimmed = note.trim();
        onConfirm(trimmed.length > 0 ? trimmed : undefined);
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={noteId}>{t("orders.review.declineNoteLabel")}</Label>
        <Textarea
          id={noteId}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder={t("orders.review.declineNotePlaceholder")}
          rows={3}
        />
      </div>
    </ConfirmDialog>
  );
};
