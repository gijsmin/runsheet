import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { EventDateSelectorMulti } from "@/modules/attendees/components/assigned-items/event-date-selector";
import {
  BlockHeader,
  Surface,
} from "@/modules/attendees/components/attendee-detail-page/attendee-detail-page-blocks";
import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";

/**
 * Attending-dates selection. Hidden when the event has no dates; a single-date
 * event renders a read-only chip (auto-assigned, no Select all/Clear). Multi-date
 * events show selectable chips plus a count and Select all / Clear; picking ≥1
 * date is required and unlocks the date-specific item columns.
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
  const multi = dates.length >= 2;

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
      <Surface>
        <div className="p-3.5">
          <EventDateSelectorMulti
            dates={dates}
            value={value}
            disabled={disabled}
            onChange={onChange}
          />
          {multi ? (
            <div className="mt-3 flex items-center justify-between gap-3 border-border-1 border-t pt-3">
              <span className="text-text-3 text-xs">
                {t("attendees.create.selectedOf", {
                  count: value.length,
                  total: dates.length,
                })}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  disabled={disabled || value.length === dates.length}
                  onClick={() => onChange(dates.map((date) => date.id))}
                >
                  {t("attendees.create.selectAll")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  disabled={disabled || value.length === 0}
                  onClick={() => onChange([])}
                >
                  {t("attendees.create.clear")}
                </Button>
              </div>
            </div>
          ) : null}
          {error ? (
            <p className="mt-2 text-destructive text-xs">{error}</p>
          ) : null}
        </div>
      </Surface>
    </section>
  );
};
