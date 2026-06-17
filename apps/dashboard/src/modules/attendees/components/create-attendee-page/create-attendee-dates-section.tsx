import { useTranslation } from "@runsheet/i18n";
import { BlockHeader } from "@/modules/attendees/components/attendee-detail-page/attendee-detail-page-blocks";
import { EventDateSelectorMulti } from "@/modules/attendees/components/item-assignment/event-date-selector";
import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";

/**
 * Attending-dates selection. Hidden when the event has no dates; a single-date
 * event renders a read-only chip (auto-assigned). Multi-date events show
 * selectable chips — the checked state is the only selection UI (no count or
 * Select all / Clear). Picking ≥1 date is required (validated on submit) and
 * unlocks the date-specific item columns.
 */
export const CreateAttendeeDatesSection = ({
  dates,
  value,
  error,
  disabled,
  onChange,
}: {
  dates: readonly EventDateOption[];
  value: readonly string[];
  error?: string | undefined;
  disabled: boolean;
  onChange: (next: string[]) => void;
}) => {
  const t = useTranslation();
  if (dates.length === 0) return null;

  return (
    <section className="w-full min-w-0">
      <BlockHeader
        title={t("attendees.create.attendingDatesTitle")}
        action={
          <span className="text-or text-text-3">
            {t("attendees.create.attendingDatesHelp")}
          </span>
        }
      />
      {/* Uncarded: the selected dates define the matrix columns below, so this
          reads as part of the same setup flow rather than a separate card. */}
      <div className="px-0.5">
        <EventDateSelectorMulti
          dates={dates}
          value={value}
          disabled={disabled}
          onChange={onChange}
        />
        {/* No count / Select all / Clear: the checked chips are the selection
            UI. Validation surfaces only after submit, via `error`. */}
        {error ? (
          <p className="mt-2 text-destructive text-xs">{error}</p>
        ) : null}
      </div>
    </section>
  );
};
