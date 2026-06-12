import { Button } from "@runsheet/ui/components/ui/button";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { useState } from "react";
import { isValidRemarkBody } from "@/modules/attendees/lib/attendee-remark-form";
import { NoteAvatar } from "./attendee-detail-page-blocks";

/**
 * Inline note composer for the Notes tab. Presentational + local draft only —
 * the create mutation, toast, and refetch are injected via `onCreate` (which
 * resolves `true` on success so the draft clears only when the note persisted).
 * Reuses the shared `isValidRemarkBody` validator.
 */
export const AttendeeNoteComposer = ({
  initials,
  busy,
  onCreate,
}: {
  initials: string;
  busy: boolean;
  onCreate: (body: string) => Promise<boolean>;
}) => {
  const [draft, setDraft] = useState("");
  const valid = isValidRemarkBody(draft);

  const submit = async () => {
    if (!valid || busy) return;
    const ok = await onCreate(draft.trim());
    if (ok) setDraft("");
  };

  return (
    <div className="grid grid-cols-[26px_1fr] items-start gap-2.5 p-3.5">
      <NoteAvatar initials={initials} className="size-7" />
      <div className="flex flex-col gap-2">
        <Textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Add internal note…"
          disabled={busy}
          rows={3}
          className="min-h-10 resize-none text-xs"
        />
        <div className="flex justify-end">
          <Button
            type="button"
            size="xs"
            disabled={!valid || busy}
            onClick={() => void submit()}
          >
            Add note
          </Button>
        </div>
      </div>
    </div>
  );
};
