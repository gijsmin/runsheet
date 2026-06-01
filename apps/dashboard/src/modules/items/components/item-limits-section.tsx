import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { InfoIcon } from "lucide-react";
import { Controller, type UseFormReturn } from "react-hook-form";
import {
  type EventDateRef,
  formatEventDate,
  InfoNote,
  RuleValidationMessage,
  Section,
  SegmentedControl,
} from "@/modules/items/components/item-rules-section-shared";
import type {
  ItemDateScope,
  ItemDraft,
  ItemQuantityLimitMode,
  PerDateLimitEntry,
} from "@/modules/items/components/types";
import {
  effectivePerDateRows,
  type PerDateRow,
} from "@/modules/items/lib/item-rule-form";

/** Limits section of the Rules tab: unlimited/total/per-date toggle, total number input, and per-date capacity table. */
export const ItemLimitsSection = ({
  form,
  eventDates,
  disabled,
}: {
  form: UseFormReturn<ItemDraft>;
  eventDates: ReadonlyArray<EventDateRef>;
  disabled: boolean;
}) => {
  const t = useTranslation();
  const dateScope = form.watch("dateScope");
  const selectedDateIds = form.watch("selectedDateIds");
  const quantityLimitMode = form.watch("quantityLimitMode");
  const quantityLimit = form.watch("quantityLimit");
  const quantityLimitError =
    quantityLimitMode === "TOTAL" &&
    (quantityLimit === null ||
      !Number.isSafeInteger(quantityLimit) ||
      quantityLimit <= 0)
      ? t("items.rules.limits.totalRequired")
      : undefined;

  return (
    <Section
      title={t("items.rules.limits.title")}
      help={t("items.rules.limits.help")}
      rightControl={
        <Controller
          control={form.control}
          name="quantityLimitMode"
          render={({ field }) => (
            <SegmentedControl
              ariaLabel={t("items.rules.limits.title")}
              value={field.value}
              disabled={disabled}
              onChange={(next: ItemQuantityLimitMode) => {
                field.onChange(next);
                if (next !== "TOTAL") {
                  form.setValue("quantityLimit", null, { shouldDirty: true });
                }
              }}
              options={[
                {
                  value: "UNLIMITED",
                  label: t("items.rules.limits.unlimited"),
                },
                { value: "TOTAL", label: t("items.rules.limits.total") },
                { value: "PER_DATE", label: t("items.rules.limits.perDate") },
              ]}
            />
          )}
        />
      }
    >
      {quantityLimitMode === "UNLIMITED" ? (
        <InfoNote message={t("items.rules.limits.unlimitedNote")} />
      ) : null}
      {quantityLimitMode === "TOTAL" ? (
        <Controller
          control={form.control}
          name="quantityLimit"
          render={({ field }) => (
            <div className="flex items-center">
              <Input
                type="text"
                inputMode="numeric"
                aria-label={t("items.rules.limits.total")}
                aria-invalid={Boolean(quantityLimitError)}
                disabled={disabled}
                className="h-9 max-w-[180px]"
                value={field.value === null ? "" : String(field.value)}
                onChange={(event) => {
                  const raw = event.target.value.replace(/[^0-9]/g, "");
                  if (raw === "") {
                    field.onChange(null);
                    return;
                  }
                  const parsed = Number(raw);
                  field.onChange(Number.isSafeInteger(parsed) ? parsed : null);
                }}
              />
              <span className="ml-2 text-text-3 text-xs">
                {t("items.rules.limits.totalSuffix")}
              </span>
            </div>
          )}
        />
      ) : null}
      {quantityLimitMode === "PER_DATE" ? (
        <Controller
          control={form.control}
          name="perDateLimits"
          render={({ field }) => {
            const perDateError = perDateLimitErrorMessage({
              dateScope,
              selectedDateIds,
              perDateLimits: field.value,
              t,
            });
            return (
              <div className="flex flex-col gap-2">
                <PerDateLimitsTable
                  dateScope={dateScope}
                  selectedDateIds={selectedDateIds}
                  eventDates={eventDates}
                  perDateLimits={field.value}
                  disabled={disabled}
                  onChange={field.onChange}
                />
                {perDateError ? (
                  <RuleValidationMessage message={perDateError} />
                ) : null}
              </div>
            );
          }}
        />
      ) : null}
      {quantityLimitError ? (
        <RuleValidationMessage message={quantityLimitError} />
      ) : null}
    </Section>
  );
};

const PerDateLimitsTable = ({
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

  const capacity = rows.reduce((sum, row) => {
    const value = Number(row.inputValue);
    if (!Number.isSafeInteger(value) || value <= 0) return sum;
    return sum + value;
  }, 0);

  const handleChange = (eventDateId: string, rawValue: string) => {
    const digits = rawValue.replace(/[^0-9]/g, "");
    const parsed = digits === "" ? 0 : Number(digits);
    const next = perDateLimits.filter(
      (entry) => entry.eventDateId !== eventDateId,
    );
    if (Number.isSafeInteger(parsed) && parsed > 0) {
      next.push({ eventDateId, limit: parsed });
    }
    onChange(next);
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
          {t("items.rules.limits.perDateFooterCapacity", { capacity })}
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

const perDateLimitErrorMessage = ({
  dateScope,
  selectedDateIds,
  perDateLimits,
  t,
}: {
  dateScope: ItemDateScope;
  selectedDateIds: string[];
  perDateLimits: PerDateLimitEntry[];
  t: ReturnType<typeof useTranslation>;
}): string | undefined => {
  const allowed = dateScope === "all" ? null : new Set(selectedDateIds);
  const invalid = perDateLimits.find((entry) => {
    const inScope = allowed === null || allowed.has(entry.eventDateId);
    if (!inScope) return false;
    return !Number.isSafeInteger(entry.limit) || entry.limit <= 0;
  });
  if (!invalid) return undefined;
  return invalid.limit === 0
    ? t("items.rules.limits.perDateInvalidZero")
    : t("items.rules.limits.perDateInvalidValue");
};
