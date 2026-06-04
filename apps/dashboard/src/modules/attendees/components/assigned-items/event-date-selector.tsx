import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { DATE_CHIP_MAX } from "@/modules/attendees/lib/assigned-items-constants";
import type {
  EventDateOption,
  EventDateRangeOption,
} from "@/modules/attendees/lib/assigned-items-types";

type DateSelectorProps = {
  dates: readonly EventDateOption[];
  ranges?: readonly EventDateRangeOption[] | undefined;
  disabled?: boolean | undefined;
};

/**
 * Adaptive event-date control. Options come only from the item's valid dates:
 * - 0 dates → renders nothing (caller hides the Date field).
 * - 1 date → read-only chip.
 * - 2–5 dates → chips (single-select for edit, multi-select for assign).
 * - >5 dates → searchable dropdown / multi-select with optional range presets.
 */
export const EventDateSelectorSingle = ({
  dates,
  ranges,
  disabled,
  value,
  onChange,
}: DateSelectorProps & {
  value: string | null;
  onChange: (next: string | null) => void;
}) => {
  if (dates.length === 0) return null;

  if (dates.length === 1) {
    const only = dates[0];
    return only ? <ReadOnlyDateChip label={only.label} /> : null;
  }

  if (dates.length <= DATE_CHIP_MAX) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {dates.map((date) => (
          <DateChip
            key={date.id}
            label={date.label}
            selected={value === date.id}
            disabled={disabled}
            onClick={() => onChange(value === date.id ? null : date.id)}
          />
        ))}
      </div>
    );
  }

  return (
    <DateDropdown
      dates={dates}
      ranges={ranges}
      disabled={disabled}
      selected={value ? [value] : []}
      multi={false}
      onToggle={(id) => onChange(id)}
      onClear={() => onChange(null)}
    />
  );
};

export const EventDateSelectorMulti = ({
  dates,
  ranges,
  disabled,
  value,
  onChange,
}: DateSelectorProps & {
  value: readonly string[];
  onChange: (next: string[]) => void;
}) => {
  if (dates.length === 0) return null;

  if (dates.length === 1) {
    const only = dates[0];
    return only ? <ReadOnlyDateChip label={only.label} /> : null;
  }

  const toggle = (id: string) =>
    onChange(
      value.includes(id) ? value.filter((v) => v !== id) : [...value, id],
    );

  if (dates.length <= DATE_CHIP_MAX) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {dates.map((date) => (
          <DateChip
            key={date.id}
            label={date.label}
            selected={value.includes(date.id)}
            disabled={disabled}
            onClick={() => toggle(date.id)}
          />
        ))}
      </div>
    );
  }

  return (
    <DateDropdown
      dates={dates}
      ranges={ranges}
      disabled={disabled}
      selected={value}
      multi
      onToggle={toggle}
      onClear={() => onChange([])}
      onSelectRange={(ids) => onChange(unique([...value, ...ids]))}
    />
  );
};

/**
 * The lone valid date for an item — non-interactive, but shown in the selected
 * state (it is the date the assignment is on) to match the chip selection.
 */
const ReadOnlyDateChip = ({ label }: { label: string }) => (
  <span className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-brand/35 bg-brand-soft px-3 font-medium text-brand-soft-fg text-sm">
    <CheckIcon className="size-3" aria-hidden />
    {label}
  </span>
);

const DateChip = ({
  label,
  selected,
  disabled,
  onClick,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean | undefined;
  onClick: () => void;
}) => (
  <button
    type="button"
    disabled={disabled}
    aria-pressed={selected}
    onClick={onClick}
    className={cn(
      "inline-flex h-7 items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors disabled:opacity-50",
      selected
        ? "border-brand/35 bg-brand-soft font-medium text-brand-soft-fg"
        : "border-border-2 bg-background text-text-2 hover:border-border-3 hover:text-foreground",
    )}
  >
    {selected ? <CheckIcon className="size-3" aria-hidden /> : null}
    {label}
  </button>
);

const DateDropdown = ({
  dates,
  ranges,
  disabled,
  selected,
  multi,
  onToggle,
  onClear,
  onSelectRange,
}: DateSelectorProps & {
  selected: readonly string[];
  multi: boolean;
  onToggle: (id: string) => void;
  onClear: () => void;
  onSelectRange?: ((ids: readonly string[]) => void) | undefined;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return dates;
    return dates.filter(
      (date) =>
        date.label.toLowerCase().includes(query) ||
        (date.sublabel ?? "").toLowerCase().includes(query),
    );
  }, [dates, search]);

  const triggerLabel =
    selected.length === 0
      ? t("attendees.items.dateChoose")
      : selected.length === 1
        ? (dates.find((d) => d.id === selected[0])?.label ??
          t("attendees.items.dateSelectedCount", { count: selected.length }))
        : t("attendees.items.dateSelectedCount", { count: selected.length });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            className="h-8 w-full justify-between font-normal text-text-2"
          />
        }
      >
        {triggerLabel}
        <ChevronDownIcon className="size-3.5 opacity-60" aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--anchor-width)] min-w-64 p-0"
        align="start"
      >
        <div className="border-border-1 border-b p-2">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("attendees.items.dateSearch")}
            size="sm"
            autoFocus
          />
        </div>
        <div className="max-h-64 overflow-y-auto p-1">
          <ul className="flex flex-col">
            {filtered.map((date) => {
              const isOn = selected.includes(date.id);
              return (
                <li key={date.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onToggle(date.id);
                      if (!multi) setOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-hover"
                  >
                    <span
                      className={cn(
                        "grid size-4 shrink-0 place-items-center rounded border",
                        isOn
                          ? "border-brand bg-brand text-white"
                          : "border-border-3",
                      )}
                      aria-hidden
                    >
                      {isOn ? <CheckIcon className="size-3" /> : null}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {date.label}
                    </span>
                    {date.sublabel ? (
                      <span className="shrink-0 text-text-3 text-xs">
                        {date.sublabel}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>

          {multi && ranges && ranges.length > 0 ? (
            <>
              <div className="mt-1 px-2 pt-2 pb-1 font-medium text-[10.5px] text-text-3 uppercase tracking-wide">
                {t("attendees.items.dateRanges")}
              </div>
              {ranges.map((range) => (
                <button
                  key={range.id}
                  type="button"
                  onClick={() => onSelectRange?.(range.eventDateIds)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-hover"
                >
                  <span className="min-w-0 flex-1 truncate">{range.label}</span>
                  {range.sublabel ? (
                    <span className="shrink-0 text-text-3 text-xs">
                      {range.sublabel}
                    </span>
                  ) : null}
                </button>
              ))}
            </>
          ) : null}
        </div>

        {multi ? (
          <div className="flex items-center justify-between border-border-1 border-t p-2">
            <span className="text-text-3 text-xs">
              {t("attendees.items.dateSelectedCount", {
                count: selected.length,
              })}
            </span>
            <div className="flex items-center gap-1">
              <Button type="button" variant="ghost" size="xs" onClick={onClear}>
                {t("attendees.items.dateClear")}
              </Button>
              <Button type="button" size="xs" onClick={() => setOpen(false)}>
                {t("attendees.items.dateApply")}
              </Button>
            </div>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
};

const unique = (values: readonly string[]): string[] => [...new Set(values)];
