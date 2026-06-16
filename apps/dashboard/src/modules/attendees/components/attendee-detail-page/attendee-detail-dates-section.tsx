import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { EventDateSelectorMulti } from "@/modules/attendees/components/assigned-items/event-date-selector";
import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";
import type { AttendeeDetailDatesEditing } from "./attendee-detail-actions";
import { BlockHeader } from "./attendee-detail-page-blocks";

/** True when two id collections hold the same ids, ignoring order/dupes. */
const sameDateSet = (a: readonly string[], b: readonly string[]): boolean => {
  if (a.length !== b.length) return false;
  const setB = new Set(b);
  return a.every((id) => setB.has(id));
};

/**
 * Attending dates on the main detail page. The selected dates define the
 * Assigned-items matrix's date columns, so this sits directly above it. Editable
 * in place when the viewer has `attendee.update`: a chip change saves immediately
 * via `editing.onSave`, and the selector stays controlled by the server `value`,
 * so a backend rejection (e.g. a removed date still has assigned items) reverts
 * the UI. Hidden for zero-date events; single-date events render the read-only
 * auto-selected chip (no picker).
 */
export const AttendeeDetailDatesSection = ({
  dates,
  value,
  editing,
  className,
}: {
  dates: readonly EventDateOption[];
  /** The attendee's selected event date ids (server truth — controls the chips). */
  value: readonly string[];
  editing?: AttendeeDetailDatesEditing | undefined;
  className?: string | undefined;
}) => {
  const t = useTranslation();
  if (dates.length === 0) return null;

  const canEdit = editing?.canEdit ?? false;
  const saving = editing?.saving ?? false;
  const isMultiDate = dates.length >= 2;

  const handleChange = (next: string[]) => {
    if (!editing || !canEdit || saving) return;
    // Multi-date events require at least one date — block clearing the last one
    // client-side rather than sending an empty set the server would reject.
    if (isMultiDate && next.length === 0) return;
    if (sameDateSet(next, value)) return;
    editing.onSave(next);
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
          value={value}
          disabled={!canEdit || saving}
          onChange={handleChange}
        />
      </div>
    </section>
  );
};
