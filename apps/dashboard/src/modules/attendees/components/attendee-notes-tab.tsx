import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { LockIcon, PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AttendeeNoteRow } from "@/modules/attendees/components/attendee-note-row";
import { AttendeeTabEmptyState } from "@/modules/attendees/components/attendee-tab-empty-state";
import type { AttendeeNote } from "@/modules/attendees/lib/attendee-detail-records";
import { isValidNoteBody } from "@/modules/attendees/lib/attendee-note-form";
import { formatNoteTimestamp } from "@/modules/attendees/lib/attendee-note-timestamp";

export type AttendeeNotesTabProps = {
  notes: readonly AttendeeNote[];
  /** `attendee.notes.manage` gates add/edit/delete; view-only otherwise. */
  canManage: boolean;
  addNote: (body: string) => Promise<unknown>;
  updateNote: (noteId: string, body: string) => Promise<unknown>;
  deleteNote: (noteId: string) => Promise<unknown>;
  onChanged: () => void;
  /** Reference time for "Today" timestamps; injectable for stories/tests. */
  now?: Date;
};

/**
 * Internal Notes tab body (design `docs/designs/attendees/notes/*`). Internal-
 * only: a lock-badged header with a note count, an add composer ("Visible to
 * your team only"), and notes rendered newest-first as author cards. Managers
 * (`attendee.notes.manage`) get the composer + per-note inline edit/delete;
 * view-only viewers (`attendee.notes.view`) see a read-only notice and the list
 * with no controls. Backend authorization stays authoritative.
 */
export const AttendeeNotesTab = ({
  notes,
  canManage,
  addNote,
  updateNote,
  deleteNote,
  onChanged,
  now,
}: AttendeeNotesTabProps) => {
  const t = useTranslation();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  // When the list is empty the composer is collapsed behind "Add the first
  // note"; once notes exist it is always open for managers.
  const [composerOpen, setComposerOpen] = useState(false);

  // Newest first; the server returns chronological, the drawer renders reversed.
  const orderedNotes = useMemo(
    () =>
      notes
        .slice()
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [notes],
  );

  const hasNotes = orderedNotes.length > 0;
  const showComposer = canManage && (hasNotes || composerOpen);
  const referenceNow = now ?? new Date();
  const todayLabel = t("attendees.notes.today");

  const submit = () => {
    if (!isValidNoteBody(draft)) return;
    setBusy(true);
    void addNote(draft.trim())
      .then(() => {
        toast.success(t("attendees.notes.addSuccess"));
        setDraft("");
        onChanged();
      })
      .catch(() => {
        toast.error(t("attendees.notes.addError"));
      })
      .finally(() => setBusy(false));
  };

  const cancelComposer = () => {
    setDraft("");
    if (!hasNotes) setComposerOpen(false);
  };

  const countLabel =
    orderedNotes.length === 0
      ? t("attendees.notes.countNone")
      : t(
          orderedNotes.length === 1
            ? "attendees.notes.count"
            : "attendees.notes.countPlural",
          { count: orderedNotes.length },
        );

  return (
    <WorkspacePaneBody>
      <section className="px-5 pt-4">
        <div className="mb-3 flex min-h-6 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="font-semibold text-foreground text-sm">
              {t("attendees.notes.sectionTitle")}
            </h2>
            <Badge variant="secondary" className="gap-1 text-text-3">
              <LockIcon className="size-3" aria-hidden="true" />
              {t("attendees.notes.internalOnly")}
            </Badge>
          </div>
          <span className="shrink-0 text-text-3 text-xs">{countLabel}</span>
        </div>

        {!canManage ? (
          <p className="mb-3 flex items-center gap-1.5 rounded-[8px] border border-border-1 bg-surface-2 px-3 py-2 text-text-3 text-xs">
            <LockIcon className="size-3 shrink-0" aria-hidden="true" />
            {t("attendees.notes.readOnlyMessage")}
          </p>
        ) : null}

        {showComposer ? (
          <div className="mb-3 overflow-hidden rounded-[10px] border border-border-1 bg-surface">
            <Textarea
              value={draft}
              disabled={busy}
              rows={3}
              placeholder={t("attendees.notes.placeholder")}
              aria-label={t("attendees.notes.placeholder")}
              className="min-h-[64px] resize-none border-0 bg-transparent px-3 py-2.5 text-sm shadow-none focus-visible:ring-0"
              onChange={(changeEvent) => setDraft(changeEvent.target.value)}
            />
            <div className="flex items-center justify-between gap-3 border-border-1 border-t px-3 py-2">
              <span className="flex min-w-0 items-center gap-1.5 text-text-3 text-xs">
                <LockIcon className="size-3 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {t("attendees.notes.visibleToTeam")}
                </span>
              </span>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={cancelComposer}
                >
                  {t("attendees.notes.cancel")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={busy || !isValidNoteBody(draft)}
                  onClick={submit}
                >
                  {t("attendees.notes.add")}
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {hasNotes ? (
          <div className="grid gap-2 pb-6">
            {orderedNotes.map((note) => (
              <AttendeeNoteRow
                key={note.id}
                note={note}
                canManage={canManage}
                timestampLabel={formatNoteTimestamp(
                  note.createdAt,
                  referenceNow,
                  todayLabel,
                )}
                updateNote={updateNote}
                deleteNote={deleteNote}
                onChanged={onChanged}
              />
            ))}
          </div>
        ) : (
          <AttendeeTabEmptyState
            icon={<LockIcon aria-hidden="true" />}
            title={t("attendees.notes.emptyTitle")}
            description={t("attendees.notes.emptyDescription")}
            action={
              canManage ? (
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setComposerOpen(true)}
                >
                  <PlusIcon className="size-3.5" aria-hidden="true" />
                  {t("attendees.notes.addFirst")}
                </Button>
              ) : undefined
            }
          />
        )}
      </section>
    </WorkspacePaneBody>
  );
};
