import { useTranslation } from "@runsheet/i18n";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import { cn } from "@runsheet/ui/lib/utils";
import { useId } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import {
  type EventDateRef,
  formatEventDate,
  InfoNote,
  invalidWhen,
  RuleValidationMessage,
  Section,
  SegmentedControl,
  toggleId,
} from "@/modules/items/components/item-rules-section-shared";
import type {
  ItemDateScope,
  ItemDraft,
} from "@/modules/items/components/types";

/** Availability section of the Rules tab: all-dates / specific-dates toggle and per-date chip selector. */
export const ItemAvailabilitySection = ({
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
  const dateError = invalidWhen(
    dateScope === "selected" && selectedDateIds.length === 0,
    t("items.rules.availability.selectedRequired"),
  );

  return (
    <Section
      title={t("items.rules.availability.title")}
      help={t("items.rules.availability.help")}
      rightControl={
        <Controller
          control={form.control}
          name="dateScope"
          render={({ field }) => (
            <SegmentedControl
              ariaLabel={t("items.rules.availability.title")}
              value={field.value}
              disabled={disabled}
              onChange={(next: ItemDateScope) => {
                field.onChange(next);
                form.setValue(
                  "appliesToMode",
                  next === "all" ? "NOT_DATE_SPECIFIC" : "SPECIFIC_DATES",
                  { shouldDirty: true },
                );
              }}
              options={[
                {
                  value: "all",
                  label: t("items.rules.availability.allDates"),
                },
                {
                  value: "selected",
                  label: t("items.rules.availability.selectedDates"),
                },
              ]}
            />
          )}
        />
      }
    >
      {dateScope === "all" ? (
        <InfoNote message={t("items.rules.availability.allDatesNote")} />
      ) : (
        <Controller
          control={form.control}
          name="selectedDateIds"
          render={({ field }) => (
            <div className="flex flex-wrap gap-2">
              {eventDates.length === 0 ? (
                <InfoNote
                  message={t("items.rules.availability.selectedRequired")}
                />
              ) : (
                eventDates.map((date) => {
                  const checked = field.value.includes(date.id);
                  return (
                    <DateChip
                      key={date.id}
                      date={date}
                      checked={checked}
                      disabled={disabled}
                      onChange={(next) => {
                        field.onChange(toggleId(field.value, date.id, next));
                      }}
                    />
                  );
                })
              )}
            </div>
          )}
        />
      )}
      {dateError ? <RuleValidationMessage message={dateError} /> : null}
    </Section>
  );
};

const DateChip = ({
  date,
  checked,
  disabled,
  onChange,
}: {
  date: EventDateRef;
  checked: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
}) => {
  const id = useId();
  const { weekday, dayLabel } = formatEventDate(date);
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-colors",
        checked
          ? "border-brand bg-brand-soft text-foreground"
          : "border-border-1 bg-surface text-text-2 hover:bg-surface-2",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <Checkbox
        id={id}
        className="size-3.5"
        checked={checked}
        onCheckedChange={(next) => onChange(next === true)}
        disabled={disabled}
      />
      <span className="font-mono text-or text-text-3 uppercase">{weekday}</span>
      <span>{dayLabel}</span>
    </label>
  );
};
