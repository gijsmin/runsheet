import { useTranslation } from "@runsheet/i18n";
import { DrawerSection } from "@/components/drawer/drawer-section";
import { EventDateSelectorMulti } from "@/modules/attendees/components/assigned-items/event-date-selector";
import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";

/**
 * Event-date selection for the create pane. Hidden when the event has no dates;
 * a single-date event renders a read-only chip (the date is auto-assigned). For
 * multi-date events the operator must pick at least one date, which also unlocks
 * the date-specific items in the picker.
 */
export const CreatePaneDatesSection = ({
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
    <DrawerSection title={t("attendees.create.datesTitle")}>
      <EventDateSelectorMulti
        dates={dates}
        value={value}
        disabled={disabled}
        onChange={onChange}
      />
      {error ? (
        <p className="mt-2 text-destructive text-xs">{error}</p>
      ) : (
        <p className="mt-2 text-text-3 text-xs">
          {t("attendees.create.datesHelp")}
        </p>
      )}
    </DrawerSection>
  );
};
