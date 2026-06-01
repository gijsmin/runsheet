import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import {
  DatePicker,
  type DatePickerRangeProps,
} from "@runsheet/ui/components/forms/datepicker";
import { cn } from "@runsheet/ui/lib/utils";
import { AlertTriangleIcon } from "lucide-react";
import type { EventDateDraft } from "@/modules/events/lib/event-date-draft";
import type { EventDateRowValidation } from "@/modules/events/lib/event-date-form";
import { RowActions } from "./row-actions";
import { ShowDayToggle } from "./show-day-toggle";

type EventDateRowProps = {
  row: EventDateDraft;
  validation: EventDateRowValidation;
  serverErrorKey?: TranslationKey | null | undefined;
  disabled?: boolean | undefined;
  /** Hide Remove for the sole remaining persisted row (last-date guard). */
  removeLocked?: boolean | undefined;
  onUpdate: (patch: Partial<EventDateDraft>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
};

const SHORT_DATETIME = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** Compact trigger label, e.g. "May 29, 19:00 – May 30, 03:00". */
const formatRange: NonNullable<DatePickerRangeProps["formatRange"]> = (
  range,
) => {
  if (!range.from) return null;
  const from = SHORT_DATETIME.format(range.from);
  return range.to ? `${from} – ${SHORT_DATETIME.format(range.to)}` : from;
};

const errorCaptionKey = (
  validation: EventDateRowValidation,
): TranslationKey | null => {
  switch (validation.kind) {
    case "missing-start":
      return "events.dates.validation.missingStart";
    case "missing-end":
      return "events.dates.validation.missingEnd";
    case "end-le-start":
      return "events.dates.validation.endBeforeStart";
    default:
      return null;
  }
};

/**
 * One inline editable event date: name, a single range DatePicker (with start +
 * end times), the Show day toggle, and duplicate/remove actions. Presentational
 * — validation and persistence are owned by the parent (per spec 0025).
 */
export const EventDateRow = ({
  row,
  validation,
  serverErrorKey,
  disabled,
  removeLocked,
  onUpdate,
  onDuplicate,
  onRemove,
}: EventDateRowProps) => {
  const t = useTranslation();
  const errorKey = serverErrorKey ?? errorCaptionKey(validation);
  const hasError = errorKey != null;
  const isOverlap = !hasError && validation.kind === "overlap";
  const overlapName =
    validation.kind === "overlap" ? validation.withName : null;

  return (
    <div
      className={cn(
        "border-t border-border-1 px-4 py-3 first:border-t-0",
        hasError ? "bg-status-red-soft/30" : null,
        isOverlap ? "bg-status-yellow-soft/30" : null,
      )}
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-3">
        <input
          type="text"
          value={row.name ?? ""}
          readOnly={disabled}
          onChange={(event) => onUpdate({ name: event.currentTarget.value })}
          placeholder={t("events.dates.row.namePlaceholder")}
          aria-label={t("events.dates.row.nameAriaLabel")}
          className="min-w-0 flex-1 rounded-md bg-transparent px-2 py-1 text-sm font-medium text-foreground placeholder:text-text-4 read-only:cursor-default hover:bg-hover focus:bg-surface focus:outline-none focus:ring-1 focus:ring-primary md:order-1"
        />
        <div className="md:order-2 md:w-80 md:min-w-0">
          <DatePicker
            mode="range"
            value={{
              from: row.startsAt ?? undefined,
              to: row.endsAt ?? undefined,
            }}
            onValueChange={(range) =>
              onUpdate({
                startsAt: range?.from ?? null,
                endsAt: range?.to ?? null,
              })
            }
            time={{
              from: { label: t("events.dates.row.startTime") },
              to: { label: t("events.dates.row.endTime") },
            }}
            formatRange={formatRange}
            placeholder={t("events.dates.row.pickRange")}
            disabled={disabled ?? false}
            className={cn(
              "w-full",
              hasError
                ? "border-destructive bg-status-red-soft text-status-red-fg hover:bg-status-red-soft"
                : null,
            )}
            buttonProps={{ "aria-label": t("events.dates.row.rangeAriaLabel") }}
          />
        </div>
        <div className="md:order-3">
          <ShowDayToggle
            value={row.isShowDay}
            disabled={disabled}
            onChange={(value) => onUpdate({ isShowDay: value })}
          />
        </div>
        {disabled ? null : (
          <div className="md:order-4 md:ml-auto">
            <RowActions
              onDuplicate={onDuplicate}
              onRemove={removeLocked ? undefined : onRemove}
              duplicateLabel={t("events.dates.row.duplicateAriaLabel")}
              removeLabel={t("events.dates.row.removeAriaLabel")}
            />
          </div>
        )}
      </div>
      {errorKey || isOverlap ? (
        <div className="mt-2 flex items-center gap-2 text-xs">
          {errorKey ? (
            <span className="inline-flex items-center gap-1 text-status-red-fg">
              <AlertTriangleIcon aria-hidden="true" className="size-3" />
              {t(errorKey)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-status-yellow-soft px-2 py-0.5 text-status-yellow-fg">
              <AlertTriangleIcon aria-hidden="true" className="size-3" />
              {t("events.dates.validation.overlaps", {
                name: overlapName ?? t("events.dates.row.namePlaceholder"),
              })}
            </span>
          )}
        </div>
      ) : null}
    </div>
  );
};
