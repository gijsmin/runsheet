import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { LockIcon } from "lucide-react";
import { useState } from "react";
import { isValidRemarkBody } from "@/modules/attendees/lib/attendee-remark-form";

/**
 * Inline composer for the Remarks tab. Presentational + local draft only — the
 * create mutation, toast, and refetch are injected via `onCreate` (which resolves
 * `true` on success so the draft clears only when the remark persisted). The lock
 * footer reassures the writer the remark stays internal; `Add remark` is disabled
 * until the (trimmed) body validates.
 */
export const AttendeeRemarkComposer = ({
  busy,
  onCreate,
}: {
  busy: boolean;
  onCreate: (body: string) => Promise<boolean>;
}) => {
  const t = useTranslation();
  const [draft, setDraft] = useState("");
  const valid = isValidRemarkBody(draft);
  const dirty = draft.length > 0;

  const submit = async () => {
    if (!valid || busy) return;
    const ok = await onCreate(draft.trim());
    if (ok) setDraft("");
  };

  return (
    <div className="rounded-[10px] border border-border-1 bg-surface transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
      <Textarea
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={t("attendees.remarks.placeholder")}
        aria-label={t("attendees.remarks.add")}
        disabled={busy}
        rows={3}
        className="min-h-[68px] resize-none border-0 bg-transparent px-3.5 py-3 text-sm shadow-none focus-visible:ring-0"
      />
      <div className="flex items-center justify-between gap-2 border-border-1 border-t px-3.5 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-text-3 text-xs">
          <LockIcon className="size-3" aria-hidden="true" />
          {t("attendees.remarks.visibleToTeam")}
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!dirty || busy}
            onClick={() => setDraft("")}
          >
            {t("attendees.remarks.cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!valid || busy}
            onClick={() => void submit()}
          >
            {t("attendees.remarks.add")}
          </Button>
        </div>
      </div>
    </div>
  );
};
