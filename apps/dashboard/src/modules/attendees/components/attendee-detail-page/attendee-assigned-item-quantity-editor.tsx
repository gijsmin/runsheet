import { Button } from "@runsheet/ui/components/ui/button";
import { CheckIcon, XIcon } from "lucide-react";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";

/**
 * Inline quantity editor that replaces one allocation chip in edit mode: a
 * compact `QuantityStepper` (min 0 — setting 0 removes that date's allocation)
 * flanked by save/cancel. Controlled by the row (draft value + busy state).
 * Escape cancels.
 */
export const AssignedItemQuantityEditor = ({
  label,
  value,
  busy,
  onChange,
  onSave,
  onCancel,
}: {
  /** Date label for context, or null for the not-date-specific allocation. */
  label: string | null;
  value: number;
  busy: boolean;
  onChange: (next: number) => void;
  onSave: () => void;
  onCancel: () => void;
}) => (
  // biome-ignore lint/a11y/noStaticElementInteractions: keydown only adds an Escape shortcut to focusable children.
  <div
    className="inline-flex items-center gap-1 rounded-md border border-border-2 bg-surface py-0.5 pr-0.5 pl-1.5"
    onKeyDown={(event) => {
      if (event.key === "Escape") onCancel();
    }}
  >
    {label ? (
      <span className="font-medium text-[11px] text-text-3">{label}</span>
    ) : null}
    <QuantityStepper
      value={value}
      onChange={onChange}
      min={0}
      disabled={busy}
      size="sm"
    />
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label="Save quantity"
      disabled={busy}
      onClick={onSave}
      className="text-status-green-fg"
    >
      <CheckIcon className="size-4" aria-hidden="true" />
    </Button>
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label="Cancel quantity edit"
      disabled={busy}
      onClick={onCancel}
      className="text-text-3"
    >
      <XIcon className="size-4" aria-hidden="true" />
    </Button>
  </div>
);
