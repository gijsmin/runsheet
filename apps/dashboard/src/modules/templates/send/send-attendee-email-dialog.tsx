import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { useState } from "react";
import { toast } from "sonner";
import { useAttendeesList } from "@/modules/attendees/api/use-attendees-list";
import { useSendAttendeeTemplateEmail } from "../api/use-send-attendee-template-email";

type SendAttendeeEmailDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templateId: string;
  templateName: string;
  /** The saved (authored) subject; shown as a send confirmation, may contain variables. */
  subject: string;
  eventId: string;
};

/**
 * Minimal "Send email" action for a saved `attendee_email` template: pick one
 * attendee, confirm the recipient, and queue the email via
 * `sendAttendeeTemplateEmail`. Distinct from preview — this confirms the email
 * will be queued for delivery. Disabled when the attendee has no email.
 */
export const SendAttendeeEmailDialog = ({
  open,
  onOpenChange,
  templateId,
  templateName,
  subject,
  eventId,
}: SendAttendeeEmailDialogProps) => {
  const t = useTranslation();
  const { rows, fetching } = useAttendeesList({ eventId, pause: !open });
  const { run, fetching: sending } = useSendAttendeeTemplateEmail();
  const [attendeeId, setAttendeeId] = useState("");

  const selected = rows.find((row) => row.id === attendeeId) ?? null;
  const recipientEmail = selected?.email ?? null;
  const canSend = selected !== null && recipientEmail !== null && !sending;

  const handleOpenChange = (next: boolean) => {
    if (!next) setAttendeeId("");
    onOpenChange(next);
  };

  const handleSelect = (id: string | null) => {
    if (id) setAttendeeId(id);
  };

  const handleSend = async () => {
    if (!selected || !recipientEmail) return;
    const outcome = await run(templateId, selected.id);
    if (outcome.ok) {
      toast.success(t("templates.send.successToast"));
      handleOpenChange(false);
      return;
    }
    toast.error(outcome.message ?? t("templates.send.errorFallback"));
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-w-md flex-col gap-4 p-5">
        <DialogHeader className="gap-1.5">
          <DialogTitle>{t("templates.send.title")}</DialogTitle>
          <DialogDescription>
            {t("templates.send.description")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-1 rounded-md border border-border-1 bg-surface-2 px-3 py-2.5">
          <div className="text-text-3 text-xs">
            {t("templates.send.templateLabel")}
          </div>
          <div className="font-medium text-foreground text-sm">
            {templateName}
          </div>
          {subject ? (
            <>
              <div className="mt-1 text-text-3 text-xs">
                {t("templates.preview.subjectLabel")}
              </div>
              <div className="text-foreground text-sm">{subject}</div>
            </>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>{t("templates.send.attendeeLabel")}</Label>
          <Select
            value={attendeeId}
            onValueChange={handleSelect}
            disabled={fetching && rows.length === 0}
          >
            <SelectTrigger
              size="sm"
              className="w-full"
              aria-label={t("templates.send.attendeeLabel")}
            >
              <SelectValue>
                {(value) =>
                  rows.find((row) => row.id === value)?.name ??
                  t("templates.send.attendeePlaceholder")
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {rows.map((row) => (
                <SelectItem key={row.id} value={row.id}>
                  {row.name}
                  {row.displayId ? ` · ${row.displayId}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {!fetching && rows.length === 0 ? (
            <p className="text-text-3 text-xs">
              {t("templates.send.noAttendees")}
            </p>
          ) : null}
          {selected && recipientEmail ? (
            <p className="text-text-3 text-xs">
              {t("templates.send.recipientLabel")}: {recipientEmail}
            </p>
          ) : null}
          {selected && !recipientEmail ? (
            <AlertMessage tone="warning" size="sm">
              {t("templates.send.noEmailWarning")}
            </AlertMessage>
          ) : null}
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => handleOpenChange(false)}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!canSend}
            onClick={() => void handleSend()}
          >
            {t("templates.send.confirm")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
