import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon, SearchIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { matchesTextSearch } from "@/lib/text-search";
import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";

/** Date control switches from chips to a searchable dropdown above this count. */
const DATE_CHIP_MAX = 5;

type DateSelectorProps = {
  dates: readonly EventDateOption[];
  disabled?: boolean | undefined;
};

/**
 * Multi-select event-date control (attending-dates selection). Renders inline
 * (never a popover):
 * - 0 dates → renders nothing.
 * - 1 date → read-only chip.
 * - 2–5 dates → chips.
 * - >5 dates → searchable grid with All / Show days / Clear and a selected count.
 *
 * `minSelected` caps how far the selection can shrink: with `minSelected={1}`
 * (attendee detail) deselecting the last remaining date is a no-op and the grid's
 * Clear control is hidden, so the attendee can never drop to zero dates.
 */
export const EventDateSelectorMulti = ({
  dates,
  disabled,
  minSelected = 0,
  value,
  onChange,
}: DateSelectorProps & {
  value: readonly string[];
  minSelected?: number | undefined;
  onChange: (next: string[]) => void;
}) => {
  if (dates.length === 0) return null;

  if (dates.length === 1) {
    const only = dates[0];
    return only ? <ReadOnlyDateChip date={only} /> : null;
  }

  const toggle = (id: string) => {
    const isSelected = value.includes(id);
    // Enforce the minimum: removing a date below the floor is a no-op.
    if (isSelected && value.length <= minSelected) return;
    onChange(isSelected ? value.filter((v) => v !== id) : [...value, id]);
  };

  if (dates.length <= DATE_CHIP_MAX) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {dates.map((date) => (
          <DateChip
            key={date.id}
            date={date}
            selected={value.includes(date.id)}
            disabled={disabled}
            onClick={() => toggle(date.id)}
          />
        ))}
      </div>
    );
  }

  return (
    <DateGrid
      dates={dates}
      disabled={disabled}
      value={value}
      canClear={minSelected <= 0}
      onToggle={toggle}
      onSelectAll={() => onChange(dates.map((date) => date.id))}
      onSelectShowDays={() =>
        onChange(dates.filter((date) => date.isShowDay).map((date) => date.id))
      }
      onClear={() => onChange([])}
    />
  );
};

/** Inline searchable date grid for the many-date assign case (matches design). */
const DateGrid = ({
  dates,
  disabled,
  value,
  canClear,
  onToggle,
  onSelectAll,
  onSelectShowDays,
  onClear,
}: {
  dates: readonly EventDateOption[];
  disabled?: boolean | undefined;
  value: readonly string[];
  /** Whether the Clear control is shown (hidden when a minimum is enforced). */
  canClear: boolean;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onSelectShowDays: () => void;
  onClear: () => void;
}) => {
  const t = useTranslation();
  const [search, setSearch] = useState("");

  // "Show days" is a selection shortcut, not a visibility filter: the grid
  // always lists every available date; it just selects the show days.
  const showDayIds = useMemo(
    () => dates.filter((date) => date.isShowDay).map((date) => date.id),
    [dates],
  );
  const hasShowDays = showDayIds.length > 0;
  const showDaysActive =
    hasShowDays &&
    value.length === showDayIds.length &&
    showDayIds.every((id) => value.includes(id));

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return dates;
    return dates.filter((date) =>
      matchesTextSearch([date.dayLabel ?? date.label, date.weekday], query),
    );
  }, [dates, search]);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {/* Full-width search on its own row on mobile; inline (flex-1) from sm up. */}
        <div className="relative w-full sm:w-auto sm:min-w-40 sm:flex-1">
          <SearchIcon
            className="-translate-y-1/2 absolute top-1/2 left-2.5 size-3.5 text-text-3"
            aria-hidden
          />
          <Input
            value={search}
            disabled={disabled}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("attendees.items.findDatePlaceholder")}
            className="h-9 w-full pl-8"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={onSelectAll}
        >
          {t("attendees.items.dateAll")}
        </Button>
        {hasShowDays ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            aria-pressed={showDaysActive}
            onClick={onSelectShowDays}
            className={cn(
              showDaysActive &&
                "border-brand/60 bg-brand-soft text-brand-soft-fg hover:bg-brand-soft",
            )}
          >
            {t("attendees.items.dateShowDays")}
          </Button>
        ) : null}
        {canClear ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={onClear}
          >
            {t("attendees.items.dateClearShort")}
          </Button>
        ) : null}
        <span className="ml-auto shrink-0 text-text-3 text-xs">
          {t("attendees.items.selectedOfCount", {
            count: value.length,
            total: dates.length,
          })}
        </span>
      </div>

      {/* Chips hug their label and wrap, so the column count adapts to the date
          names (short dates pack tight; long named dates take the room they
          need) instead of being forced into a fixed grid. */}
      <div className="max-h-44 overflow-y-auto rounded-lg border border-border-2 bg-surface-2 p-1.5 sm:max-h-60">
        <div className="flex flex-wrap gap-1.5">
          {visible.map((date) => (
            <DateChip
              key={date.id}
              date={date}
              selected={value.includes(date.id)}
              disabled={disabled}
              onClick={() => onToggle(date.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

/** The lone valid date for an item — non-interactive, shown selected. */
const ReadOnlyDateChip = ({ date }: { date: EventDateOption }) => (
  <span className="inline-flex items-center gap-2 rounded-lg border border-brand/40 bg-brand-soft px-2.5 py-1.5">
    <CheckSquare selected />
    {date.weekday ? (
      <span className="font-mono text-[10px] pt-0.5 text-brand-soft-fg uppercase tracking-wide">
        {date.weekday}
      </span>
    ) : null}
    <span className="font-medium text-[13px] text-brand-soft-fg">
      {date.dayLabel ?? date.label}
    </span>
  </span>
);

/** Design date chip: checkbox square + mono weekday + compact day label. */
const DateChip = ({
  date,
  selected,
  disabled,
  onClick,
  className,
}: {
  date: EventDateOption;
  selected: boolean;
  disabled?: boolean | undefined;
  onClick: () => void;
  className?: string | undefined;
}) => (
  <button
    type="button"
    disabled={disabled}
    aria-pressed={selected}
    aria-label={date.label}
    onClick={onClick}
    className={cn(
      "inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-2.5 py-1.5 transition-colors disabled:opacity-50",
      selected
        ? "border-brand/40 bg-brand-soft"
        : "border-border-2 bg-background hover:border-border-3",
      className,
    )}
  >
    <CheckSquare selected={selected} />
    {date.weekday ? (
      <span
        className={cn(
          "font-mono text-[10px] uppercase pt-0.5 tracking-wide",
          selected ? "text-brand-soft-fg" : "text-text-3",
        )}
      >
        {date.weekday}
      </span>
    ) : null}
    <span
      className={cn(
        "font-medium text-[13px]",
        selected ? "text-brand-soft-fg" : "text-foreground",
      )}
    >
      {date.dayLabel ?? date.label}
    </span>
  </button>
);

/** The checkbox indicator inside a date chip/cell. */
const CheckSquare = ({ selected }: { selected: boolean }) => (
  <span
    className={cn(
      "grid size-4 shrink-0 place-items-center rounded border",
      selected
        ? "border-brand bg-brand text-white"
        : "border-border-3 bg-background",
    )}
    aria-hidden
  >
    {selected ? <CheckIcon className="size-3" /> : null}
  </span>
);
