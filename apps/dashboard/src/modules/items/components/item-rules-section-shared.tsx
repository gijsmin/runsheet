import { cn } from "@runsheet/ui/lib/utils";
import { InfoIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ItemValidationMessage } from "@/modules/items/components/item-validation-message";

/** Card-style section wrapper for a rules group with a title, helper text, and optional right-aligned control. */
export const Section = ({
  title,
  help,
  rightControl,
  children,
}: {
  title: string;
  help: string;
  rightControl?: ReactNode | undefined;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-3 border-border-1 border-t px-5 py-4 first:border-t-0">
    <header className="flex items-start gap-4">
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-foreground text-sm">{title}</h3>
        <p className="text-text-3 text-xs leading-snug">{help}</p>
      </div>
      {rightControl ?? null}
    </header>
    {children}
  </section>
);

/** Soft info card used by rules sections when no input is required. */
export const InfoNote = ({ message }: { message: string }) => (
  <div className="flex items-start gap-2 rounded-md border border-border-2 bg-surface-3 px-3 py-2 text-text-3 text-xs">
    <InfoIcon className="mt-px size-3.5" aria-hidden="true" />
    <span>{message}</span>
  </div>
);

/** Inline validation message for an item rules-section field. */
export const RuleValidationMessage = ({ message }: { message: string }) => (
  <ItemValidationMessage>{message}</ItemValidationMessage>
);

/** Pill-style segmented toggle used to switch a rules-section mode (e.g. UNLIMITED / TOTAL / PER_DATE). */
export const SegmentedControl = <TValue extends string>({
  ariaLabel,
  options,
  value,
  disabled,
  onChange,
}: {
  ariaLabel: string;
  options: ReadonlyArray<{ value: TValue; label: string }>;
  value: TValue;
  disabled: boolean;
  onChange: (next: TValue) => void;
}) => (
  <div
    role="group"
    aria-label={ariaLabel}
    className="inline-flex rounded-md border border-border-2 bg-surface-3 p-0.5 text-xs"
  >
    {options.map((option) => {
      const active = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          disabled={disabled}
          aria-pressed={active}
          className={cn(
            "rounded border border-transparent px-2.5 py-1 transition-colors",
            active
              ? "border-border-2 bg-surface font-medium text-foreground shadow-sm"
              : "text-text-2 hover:text-foreground",
            disabled && "cursor-not-allowed opacity-60",
          )}
          onClick={() => {
            if (!active) onChange(option.value);
          }}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);

/** Returns `message` when `condition` is true, otherwise `undefined`. */
export const invalidWhen = (
  condition: boolean,
  message: string,
): string | undefined => (condition ? message : undefined);

/** Toggle membership of `id` in `current`: adds when `next` is true, removes otherwise. */
export const toggleId = (
  current: string[],
  id: string,
  next: boolean,
): string[] => {
  if (next) {
    if (current.includes(id)) return current;
    return [...current, id];
  }
  if (!current.includes(id)) return current;
  return current.filter((entry) => entry !== id);
};

export type EventDateRef = {
  id: string;
  startsAt?: string | null;
  endsAt?: string | null;
  name?: string | null;
};

export type GuestlistRef = {
  id: string;
  name: string;
  color?: string | null;
  activeCount?: number | null;
};

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
});
const DAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
});

/** Format an event date into a short weekday code + day/month label, falling back to the event date name when unparseable. */
export const formatEventDate = (
  date: EventDateRef,
): { weekday: string; dayLabel: string } => {
  if (!date.startsAt) {
    return {
      weekday: "",
      dayLabel: (date.name?.trim() || date.id) ?? date.id,
    };
  }
  const parsed = new Date(date.startsAt);
  if (Number.isNaN(parsed.getTime())) {
    return {
      weekday: "",
      dayLabel: (date.name?.trim() || date.id) ?? date.id,
    };
  }
  return {
    weekday: WEEKDAY_FORMATTER.format(parsed),
    dayLabel: DAY_FORMATTER.format(parsed),
  };
};
