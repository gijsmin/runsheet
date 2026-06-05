import { useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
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
import { cn } from "@runsheet/ui/lib/utils";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { AttendeeNote } from "@/modules/attendees/lib/attendee-detail-records";
import { isValidNoteBody } from "@/modules/attendees/lib/attendee-note-form";
import { formatUserName } from "@/modules/workspaces/members/lib/member-row-model";

/**
 * One internal note card (design `notes-list.png` / `inline-edit.png`). Shows the
 * author avatar + name + workspace title, a right-aligned timestamp with an
 * optional "Edited" pill, and the body with a "Show more" clamp for long text.
 * Managers reveal an edit affordance on hover/focus; editing swaps in a textarea
 * with an inline Delete (confirmed) + Cancel + Save footer. Delete is a
 * server-side soft delete.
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

  const authorName = note.createdBy
    ? formatUserName(note.createdBy)
    : t("attendees.notes.sectionTitle");
  const authorSeed = note.createdBy?.id ?? note.id;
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

  const runDelete = () => {
    setBusy(true);
    void deleteNote(note.id)
      .then(() => {
        toast.success(t("attendees.notes.deleteSuccess"));
        setConfirmDelete(false);
        setEditing(false);
        onChanged();
      })
      .catch(() => {
        toast.error(t("attendees.notes.deleteError"));
      })
      .finally(() => setBusy(false));
  };

  if (editing) {
    return (
      <div className="rounded-[10px] border border-primary bg-surface px-3.5 py-3 ring-1 ring-primary/20">
        <Textarea
          value={draft}
          disabled={busy}
          rows={3}
          aria-label={t("attendees.notes.editAria")}
          className="min-h-[76px] resize-none text-sm"
          onChange={(changeEvent) => setDraft(changeEvent.target.value)}
        />
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            className="gap-1.5 px-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2Icon className="size-3.5" aria-hidden="true" />
            {t("attendees.notes.deleteInline")}
          </Button>
          <div className="flex items-center gap-2">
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

        <DeleteConfirmDialog
          open={confirmDelete}
          busy={busy}
          onOpenChange={setConfirmDelete}
          onConfirm={runDelete}
        />
      </div>
    );
  }

  return (
    <div className="group rounded-[10px] border border-border-1 bg-surface px-3.5 py-3 transition-colors hover:bg-surface-2">
      <div className="flex items-center gap-2.5">
        <SeededAvatar
          name={authorName}
          seed={authorSeed}
          className="size-7 shrink-0 text-or"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-foreground text-sm leading-tight">
            {authorName}
          </p>
          {note.createdByTitle ? (
            <p className="truncate text-text-3 text-xs leading-tight">
              {note.createdByTitle}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {wasEdited ? (
            <span className="rounded-full bg-surface-3 px-1.5 py-0.5 text-[10.5px] text-text-3 leading-none">
              {t("attendees.notes.edited")}
            </span>
          ) : null}
          <time dateTime={note.createdAt} className="text-text-3 text-xs">
            {timestampLabel}
          </time>
          {canManage ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-6 text-text-3 opacity-0 transition-opacity focus-visible:opacity-100 hover:text-foreground group-hover:opacity-100"
              aria-label={t("attendees.notes.editAria")}
              onClick={() => {
                setDraft(note.body);
                setEditing(true);
              }}
            >
              <PencilIcon className="size-3" aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </div>
      <NoteBody body={note.body} />
    </div>
  );
};

/** Note body with a 3-line clamp and a "Show more" / "Show less" toggle. */
const NoteBody = ({ body }: { body: string }) => {
  const t = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [clampable, setClampable] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);

  // Measure overflow only while clamped; once detected we keep the toggle so
  // expanding to "Show less" doesn't recompute it away.
  useLayoutEffect(() => {
    if (expanded) return;
    const el = ref.current;
    if (!el) return;
    setClampable(el.scrollHeight > el.clientHeight + 1);
  }, [body, expanded]);

  return (
    <div className="mt-2.5">
      <p
        ref={ref}
        className={cn(
          "whitespace-pre-wrap break-words text-foreground text-sm leading-relaxed",
          !expanded && "line-clamp-3",
        )}
      >
        {body}
      </p>
      {clampable ? (
        <button
          type="button"
          className="mt-1 text-primary text-xs hover:underline"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded
            ? t("attendees.notes.showLess")
            : t("attendees.notes.showMore")}
        </button>
      ) : null}
    </div>
  );
};

const DeleteConfirmDialog = ({
  open,
  busy,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) => {
  const t = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
            onClick={onConfirm}
          >
            {t("attendees.notes.delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
