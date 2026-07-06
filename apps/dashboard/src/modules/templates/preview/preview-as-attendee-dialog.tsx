import { useTranslation } from "@runsheet/i18n";
import { TemplateRenderer } from "@runsheet/template-renderer/react";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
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
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { useState } from "react";
// Attendee selection reuses the attendees module's list hook (per the Phase 3A
// instruction to reuse existing attendee selection rather than rebuild it).
import { useAttendeesList } from "@/modules/attendees/api/use-attendees-list";
import { useTemplatePreview } from "../api/use-template-preview";

type PreviewAsAttendeeDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templateId: string;
  eventId: string;
  /** Email templates show the resolved subject + a "no email is sent" notice. */
  isEmail: boolean;
};

/**
 * "Preview as attendee" for a saved briefing-page or attendee-email template.
 * Selecting an attendee renders the template through the production
 * `templatePreview` path (the same render model the external surfaces use) and
 * surfaces friendly errors. For email templates it also shows the resolved subject
 * and a non-sending notice; the action button previews as non-clickable.
 */
export const PreviewAsAttendeeDialog = ({
  open,
  onOpenChange,
  templateId,
  eventId,
  isEmail,
}: PreviewAsAttendeeDialogProps) => {
  const t = useTranslation();
  const { state, run, reset } = useTemplatePreview();
  const [attendeeId, setAttendeeId] = useState("");
  // Only fetch attendees while the dialog is open.
  const { rows, fetching } = useAttendeesList({ eventId, pause: !open });

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      reset();
      setAttendeeId("");
    }
    onOpenChange(next);
  };

  const handleSelect = (id: string | null) => {
    if (!id) return;
    setAttendeeId(id);
    void run(templateId, id);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-4 p-5 sm:max-w-5xl">
        <DialogHeader className="gap-1.5">
          <DialogTitle>{t("templates.preview.title")}</DialogTitle>
          <DialogDescription>
            {t("templates.preview.description")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label>{t("templates.preview.attendeeLabel")}</Label>
          <Select
            value={attendeeId}
            onValueChange={handleSelect}
            disabled={fetching && rows.length === 0}
          >
            <SelectTrigger
              size="sm"
              className="w-full"
              aria-label={t("templates.preview.attendeeLabel")}
            >
              <SelectValue>
                {(value) =>
                  rows.find((row) => row.id === value)?.name ??
                  t("templates.preview.attendeePlaceholder")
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
              {t("templates.preview.noAttendees")}
            </p>
          ) : null}
          {isEmail ? (
            <p className="text-text-3 text-xs">
              {t("templates.preview.noSendNotice")}
            </p>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-hidden rounded-md border border-border-1">
          {state.kind === "idle" ? (
            <div className="grid min-h-40 place-items-center p-6 text-center text-sm text-text-3">
              {t("templates.preview.selectPrompt")}
            </div>
          ) : state.kind === "loading" ? (
            <div className="grid min-h-40 place-items-center p-6">
              <Spinner />
            </div>
          ) : state.kind === "ok" ? (
            isEmail ? (
              <div className="flex h-full min-h-0 flex-col">
                {state.subject !== null ? (
                  <div className="shrink-0 border-border-1 border-b bg-surface px-4 py-2.5">
                    <div className="text-text-3 text-xs">
                      {t("templates.preview.subjectLabel")}
                    </div>
                    <div className="font-medium text-foreground text-sm">
                      {state.subject}
                    </div>
                  </div>
                ) : null}
                <div className="min-h-0 flex-1">
                  <TemplateRenderer model={state.model} surface="dialog" />
                </div>
              </div>
            ) : (
              <TemplateRenderer model={state.model} surface="dialog" />
            )
          ) : (
            <div className="p-4">
              <AlertMessage tone="error" size="sm">
                {state.message ?? t("templates.preview.errorFallback")}
              </AlertMessage>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
