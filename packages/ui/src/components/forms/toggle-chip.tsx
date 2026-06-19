import { CheckIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

interface ToggleChipProps {
  /** Selected state (controlled). */
  selected: boolean;
  /** Fired when the chip is activated. */
  onToggle: () => void;
  /** Primary label (e.g. "Show Day 1"). */
  label: ReactNode;
  /** Optional short eyebrow above/before the label (e.g. "THU"); rendered mono-uppercase. */
  eyebrow?: ReactNode | undefined;
  disabled?: boolean | undefined;
  /** Accessible label when the visible content isn't enough on its own. */
  ariaLabel?: string | undefined;
  className?: string | undefined;
}

/** Checkbox-square indicator shown inside the chip. */
const CheckSquare = ({ selected }: { selected: boolean }) => (
  <span
    className={cn(
      "grid size-4 shrink-0 place-items-center rounded border",
      selected
        ? "border-brand bg-brand text-white"
        : "border-border-3 bg-background",
    )}
    aria-hidden="true"
  >
    {selected ? <CheckIcon className="size-3" /> : null}
  </span>
);

/**
 * Multi-select toggle chip — a checkbox square, an optional short eyebrow, and a
 * label, filled brand-soft when selected. For independent on/off selections like
 * the attendee "Attending dates" row (compose several in a flex-wrap row).
 * Controlled and presentational. Differs from `SegmentedControl` (exclusive
 * single choice) — these toggle independently. No shadows (v2.5 §12).
 */
export const ToggleChip = ({
  selected,
  onToggle,
  label,
  eyebrow,
  disabled = false,
  ariaLabel,
  className,
}: ToggleChipProps) => (
  <button
    type="button"
    disabled={disabled}
    aria-pressed={selected}
    aria-label={ariaLabel}
    onClick={onToggle}
    className={cn(
      "inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-2.5 py-1.5 transition-colors disabled:opacity-50",
      selected
        ? "border-brand/40 bg-brand-soft"
        : "border-border-2 bg-background hover:border-border-3",
      className,
    )}
  >
    <CheckSquare selected={selected} />
    {eyebrow ? (
      <span
        className={cn(
          "pt-0.5 font-mono text-[10px] uppercase tracking-wide",
          selected ? "text-brand-soft-fg" : "text-text-3",
        )}
      >
        {eyebrow}
      </span>
    ) : null}
    <span
      className={cn(
        "font-medium text-[13px]",
        selected ? "text-brand-soft-fg" : "text-foreground",
      )}
    >
      {label}
    </span>
  </button>
);
