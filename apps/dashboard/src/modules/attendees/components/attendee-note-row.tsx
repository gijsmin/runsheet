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
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { AttendeeNote } from "@/modules/attendees/lib/attendee-detail-records";
import { isValidNoteBody } from "@/modules/attendees/lib/attendee-note-form";
import { formatUserName } from "@/modules/workspaces/members/lib/member-row-model";

/**
 * One internal note (design `EmptyState` NoNotes sibling rows). Shows the body,
 * author, and timestamp; managers get inline edit (textarea) + a delete-confirm.
 * Soft-delete happens server-side via the Task 09 hook.
 */
export const AttendeeNoteRow = ({
  note,
  canManage,
  timestampLabel,
  updateNote,
  deleteNote,
  onChanged,
}: {
  note: AttendeeNote;
  canManage: boolean;
  timestampLabel: string;
  updateNote: (noteId: string, body: string) => Promise<unknown>;
  deleteNote: (noteId: string) => Promise<unknown>;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.body);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const authorName = note.createdBy ? formatUserName(note.createdBy) : null;
  const wasEdited = note.updatedAt !== note.createdAt;

  const saveEdit = () => {
    if (!isValidNoteBody(draft)) return;
    setBusy(true);
    void updateNote(note.id, draft.trim())
      .then(() => {
        toast.success(t("attendees.notes.updateSuccess"));
        setEditing(false);
        onChanged();
      })
      .catch(() => {
        toast.error(t("attendees.notes.updateError"));
      })
      .finally(() => setBusy(false));
  };

  return (
    <div className="rounded-[8px] border border-border-1 bg-surface px-3 py-2.5 transition-colors hover:bg-surface-2">
      {editing ? (
        <div className="grid gap-2">
          <Textarea
            value={draft}
            disabled={busy}
            rows={3}
            aria-label={t("attendees.notes.editAria")}
            className="min-h-[76px] resize-none text-sm"
            onChange={(changeEvent) => setDraft(changeEvent.target.value)}
          />
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => {
                setEditing(false);
                setDraft(note.body);
              }}
            >
              {t("attendees.notes.cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={busy || !isValidNoteBody(draft)}
              onClick={saveEdit}
            >
              {t("attendees.notes.saveEdit")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-1.5">
          <div className="flex items-start gap-3">
            <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-foreground text-sm leading-relaxed">
              {note.body}
            </p>
            {canManage ? (
              <span className="-mr-1 flex shrink-0 items-center gap-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-6 text-text-3 hover:text-foreground"
                  aria-label={t("attendees.notes.editAria")}
                  onClick={() => {
                    setDraft(note.body);
                    setEditing(true);
                  }}
                >
                  <PencilIcon className="size-3" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-6 text-text-3 hover:text-destructive"
                  aria-label={t("attendees.notes.deleteAria")}
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2Icon className="size-3" aria-hidden="true" />
                </Button>
              </span>
            ) : null}
          </div>
          <div className="flex min-w-0 items-center gap-2 text-text-3 text-xxs">
            {authorName ? (
              <span className="min-w-0 truncate">{authorName}</span>
            ) : null}
            {authorName ? <span className="text-text-4">·</span> : null}
            <time dateTime={note.createdAt} className="font-mono text-or">
              {timestampLabel}
            </time>
            {wasEdited ? (
              <span className="text-text-4">{t("attendees.notes.edited")}</span>
            ) : null}
          </div>
        </div>
      )}

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>{t("attendees.notes.deleteConfirmTitle")}</DialogTitle>
            <DialogDescription>
              {t("attendees.notes.deleteConfirmDescription")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={busy}
              onClick={() => {
                setBusy(true);
                void deleteNote(note.id)
                  .then(() => {
                    toast.success(t("attendees.notes.deleteSuccess"));
                    setConfirmDelete(false);
                    onChanged();
                  })
                  .catch(() => {
                    toast.error(t("attendees.notes.deleteError"));
                  })
                  .finally(() => setBusy(false));
              }}
            >
              {t("attendees.notes.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
