import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { InfoIcon } from "lucide-react";
import {
  type EventDateRef,
  formatEventDate,
} from "@/modules/items/components/item-rules-section-shared";
import type {
  ItemDateScope,
  PerDateLimitEntry,
} from "@/modules/items/components/types";
import {
  sumPerDateCapacity,
  updatePerDateLimitEntry,
} from "@/modules/items/lib/item-limits-form";
import {
  effectivePerDateRows,
  type PerDateRow,
} from "@/modules/items/lib/item-rule-form";

export const PerDateLimitsTable = ({
  dateScope,
  selectedDateIds,
  eventDates,
  perDateLimits,
  disabled,
  onChange,
}: {
  dateScope: ItemDateScope;
  selectedDateIds: string[];
  eventDates: ReadonlyArray<EventDateRef>;
  perDateLimits: PerDateLimitEntry[];
  disabled: boolean;
  onChange: (next: PerDateLimitEntry[]) => void;
}) => {
  const t = useTranslation();
  const eventDateLikes = eventDates.map((date) => {
    const { weekday, dayLabel } = formatEventDate(date);
    return { id: date.id, weekday, date: dayLabel };
  });
  const rows = effectivePerDateRows({
    dateScope,
    selectedDateIds,
    eventDates: eventDateLikes,
    perDateLimits,
  });

  if (dateScope === "selected" && selectedDateIds.length === 0) {
    return (
      <div className="flex items-start gap-2 rounded-md bg-surface-2 px-3 py-2 text-text-3 text-xs">
        <InfoIcon className="mt-px size-3.5" aria-hidden="true" />
        <span>{t("items.rules.limits.perDateNoDatesSelected")}</span>
      </div>
    );
  }

  const handleChange = (eventDateId: string, rawValue: string) => {
    onChange(
      updatePerDateLimitEntry({
        perDateLimits,
        eventDateId,
        rawValue,
      }),
    );
  };

  return (
    <div className="overflow-hidden rounded-md border border-border-1">
      <div className="grid grid-cols-[1fr_120px] bg-surface-2 px-3 py-2 text-text-3 text-xxs uppercase tracking-wide">
        <span>{t("items.rules.limits.perDateHeaderDate")}</span>
        <span className="text-right">
          {t("items.rules.limits.perDateHeaderLimit")}
        </span>
      </div>
      {rows.map((row) => (
        <PerDateLimitRow
          key={row.eventDateId}
          row={row}
          disabled={disabled}
          onChange={(value) => handleChange(row.eventDateId, value)}
        />
      ))}
      <div className="grid grid-cols-2 border-border-1 border-t bg-surface-2 px-3 py-2 text-text-3 text-xxs">
        <span>
          {t("items.rules.limits.perDateFooterDates", { count: rows.length })}
        </span>
        <span className="text-right">
          {t("items.rules.limits.perDateFooterCapacity", {
            capacity: sumPerDateCapacity(rows),
          })}
        </span>
      </div>
    </div>
  );
};

const PerDateLimitRow = ({
  row,
  disabled,
  onChange,
}: {
  row: PerDateRow;
  disabled: boolean;
  onChange: (next: string) => void;
}) => (
  <div className="grid grid-cols-[1fr_120px] items-center border-border-1 border-t px-3 py-2">
    <span className="flex items-center gap-2 text-foreground text-sm">
      {row.weekday ? (
        <span className="font-mono text-or text-text-3 uppercase">
          {row.weekday}
        </span>
      ) : null}
      {row.date}
    </span>
    <Input
      type="text"
      inputMode="numeric"
      value={row.inputValue}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      className="ml-auto h-8 w-[100px] text-right"
      placeholder="0"
    />
  </div>
);
