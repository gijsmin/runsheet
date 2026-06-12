import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@runsheet/ui/components/ui/combobox";
import { CalendarPlus } from "lucide-react";
import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";

/**
 * Footer affordance in the expanded item editor: a multi-select combobox of the
 * item's still-addable event dates (the date control the assign flow already
 * uses, reused here for parity). Selecting/deselecting a date drives `onChange`;
 * the parent reconciles the chosen dates into staged draft allocation rows. This
 * stages only — nothing persists until the editor's Save. The parent hides it
 * when no dates are addable.
 */
export const AssignedItemAddDateDropdown = ({
  dates,
  value,
  onChange,
  disabled = false,
}: {
  /** Event dates that can still be added to this item (item valid dates − used). */
  dates: readonly EventDateOption[];
  /** Currently-staged dates (the draft allocations), reflected as checked items. */
  value: readonly EventDateOption[];
  onChange: (next: readonly EventDateOption[]) => void;
  disabled?: boolean;
}) => {
  const t = useTranslation();
  return (
    <Combobox
      items={dates as EventDateOption[]}
      value={value as EventDateOption[]}
      multiple
      disabled={disabled}
      itemToStringLabel={(date) => date.label}
      itemToStringValue={(date) => date.id}
      isItemEqualToValue={(date, current) => date.id === current.id}
      onValueChange={(next: EventDateOption[]) => onChange(next)}
    >
      <ComboboxTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-text-2"
            disabled={disabled}
            aria-label={t("attendees.detail.page.addDates")}
          />
        }
      >
        <CalendarPlus className="size-3.5" aria-hidden="true" />
        {t("attendees.detail.page.addDates")}
      </ComboboxTrigger>
      <ComboboxContent aria-label={t("attendees.detail.page.addDates")}>
        <ComboboxInput
          showTrigger={false}
          placeholder={t("attendees.detail.page.searchDates")}
        />
        <ComboboxEmpty>{t("attendees.detail.page.noDates")}</ComboboxEmpty>
        <ComboboxList>
          {(date: EventDateOption) => (
            <ComboboxItem key={date.id} value={date}>
              {date.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
};
