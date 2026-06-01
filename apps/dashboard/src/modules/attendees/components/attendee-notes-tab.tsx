import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { StickyNoteIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DrawerSection } from "@/components/drawer/drawer-section";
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
};

/**
 * Notes tab body (spec 0029 §UI Notes; design `EmptyState` NoNotes). Lists notes
 * newest-first with an add composer plus per-note edit/delete (soft) for note
 * managers (`attendee.notes.manage`); view-only viewers (`attendee.notes.view`)
 * see the list without controls. Delete is a soft delete server-side.
 */
export const AttendeeNotesTab = ({
  notes,
  canManage,
  addNote,
  updateNote,
  deleteNote,
  onChanged,
}: AttendeeNotesTabProps) => {
  const t = useTranslation();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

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

  return (
    <WorkspacePaneBody>
      <DrawerSection title={t("attendees.notes.sectionTitle")}>
        {canManage ? (
          <div className="mb-3 grid gap-2 rounded-[9px] border border-border-1 bg-surface-2 p-2.5">
            <Textarea
              value={draft}
              disabled={busy}
              rows={3}
              placeholder={t("attendees.notes.placeholder")}
              aria-label={t("attendees.notes.placeholder")}
              className="min-h-[76px] resize-none border-0 bg-transparent px-1 py-1 text-sm shadow-none focus-visible:ring-0"
              onChange={(changeEvent) => setDraft(changeEvent.target.value)}
            />
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                className="h-8 px-3 text-xs"
                disabled={busy || !isValidNoteBody(draft)}
                onClick={submit}
              >
                {t("attendees.notes.add")}
              </Button>
            </div>
          </div>
        ) : null}

        {orderedNotes.length > 0 ? (
          <div className="grid gap-2 pb-6">
            {orderedNotes.map((note) => (
              <AttendeeNoteRow
                key={note.id}
                note={note}
                canManage={canManage}
                timestampLabel={formatNoteTimestamp(note.createdAt)}
                updateNote={updateNote}
                deleteNote={deleteNote}
                onChanged={onChanged}
              />
            ))}
          </div>
        ) : (
          <AttendeeTabEmptyState
            icon={<StickyNoteIcon aria-hidden="true" />}
            title={t("attendees.notes.emptyTitle")}
            description={t("attendees.notes.emptyDescription")}
          />
        )}

        {!canManage && orderedNotes.length > 0 ? (
          <p className="pb-4 text-text-3 text-xs">
            {t("attendees.notes.viewOnlyNote")}
          </p>
        ) : null}
      </DrawerSection>
    </WorkspacePaneBody>
  );
};
