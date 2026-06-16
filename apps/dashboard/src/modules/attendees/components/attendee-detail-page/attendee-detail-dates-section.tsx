import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { useEffect, useRef, useState } from "react";
import { useDebouncedCallback } from "@/lib/use-debounced-callback";
import { EventDateSelectorMulti } from "@/modules/attendees/components/assigned-items/event-date-selector";
import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";
import type { AttendeeDetailDatesEditing } from "./attendee-detail-actions";
import { BlockHeader } from "./attendee-detail-page-blocks";

/** Debounce window so a quick deselect→reselect swap saves once, as the final set. */
const DATES_SAVE_DELAY_MS = 500;

/**
 * Attending dates on the main detail page. The selected dates define the
 * Assigned-items matrix's date columns, so this sits directly above it.
 *
 * Editable in place when the viewer has `attendee.update`: chips toggle freely
 * (optimistic local state — you can clear and re-pick, including transiently
 * selecting none), and a **debounced** save persists the settled set. The server
 * value re-syncs on success; a rejected save (a removed date still has assigned
 * items, or an empty set on a multi-date event) reverts the selection and the
 * runner toasts why. Hidden for zero-date events; single-date events render the
 * read-only auto-selected chip (no picker).
 */
export const AttendeeDetailDatesSection = ({
  dates,
  value,
  editing,
  className,
}: {
  dates: readonly EventDateOption[];
  /** The attendee's selected event date ids (server truth). */
  value: readonly string[];
  editing?: AttendeeDetailDatesEditing | undefined;
  className?: string | undefined;
}) => {
  const t = useTranslation();
  const canEdit = editing?.canEdit ?? false;
  const saving = editing?.saving ?? false;

  // Optimistic selection: toggles apply instantly; the server value is the truth
  // we re-sync to (after a save's refetch, or revert a rejected change).
  const [local, setLocal] = useState<readonly string[]>(value);
  const serverRef = useRef(value);
  serverRef.current = value;
  useEffect(() => {
    setLocal(value);
  }, [value]);

  const onSave = editing?.onSave;
  const debouncedSave = useDebouncedCallback((next: string[]) => {
    if (!onSave) return;
    void onSave(next).then((ok) => {
      if (!ok) setLocal(serverRef.current);
    });
  }, DATES_SAVE_DELAY_MS);

  if (dates.length === 0) return null;

  const handleChange = (next: string[]) => {
    if (!canEdit) return;
    setLocal(next);
    debouncedSave.call(next);
  };

  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader
        title={t("attendees.detail.dates.title")}
        action={
          <span className="text-or text-text-3">
            {saving
              ? t("attendees.detail.dates.saving")
              : t("attendees.detail.dates.help")}
          </span>
        }
      />
      {/* Uncarded: the selected dates define the matrix columns below, so this
          reads as part of the same items workflow rather than a separate card. */}
      <div className="px-0.5">
        <EventDateSelectorMulti
          dates={dates}
          value={local}
          disabled={!canEdit || saving}
          onChange={handleChange}
        />
      </div>
    </section>
  );
};
