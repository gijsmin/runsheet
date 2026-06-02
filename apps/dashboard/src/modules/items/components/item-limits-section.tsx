import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { Controller, type UseFormReturn } from "react-hook-form";
import { PerDateLimitsTable } from "@/modules/items/components/item-limits-section/per-date-limits-table";
import {
  type EventDateRef,
  InfoNote,
  RuleValidationMessage,
  Section,
  SegmentedControl,
} from "@/modules/items/components/item-rules-section-shared";
import type {
  ItemDraft,
  ItemQuantityLimitMode,
} from "@/modules/items/components/types";
import { perDateLimitErrorKey } from "@/modules/items/lib/item-limits-form";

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
            const perDateErrorKey = perDateLimitErrorKey({
              dateScope,
              selectedDateIds,
              perDateLimits: field.value,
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
                {perDateErrorKey ? (
                  <RuleValidationMessage message={t(perDateErrorKey)} />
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
