import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { cn } from "@runsheet/ui/lib/utils";
import type { AllocationStatusBreakdown } from "@/modules/attendees/lib/item-assignment/allocation-status";
import { AllocationStatusBar } from "./allocation-status-bar";

/** Parse a raw input value into a non-negative integer (empty/invalid → 0). */
export const parseQuantity = (raw: string): number => {
  const digits = raw.replace(/\D/g, "");
  return digits === "" ? 0 : Number.parseInt(digits, 10);
};

/**
 * The create-attendee quantity cell: a bare numeric input (the shared table shell
 * owns the surrounding `<TableCell>`, divider and unavailable-dash). Renders the
 * staged value; medium/foreground when > 0, muted at 0.
 */
export const QuantityInputCell = ({
  value,
  itemName,
  columnLabel,
  disabled,
  onChange,
}: {
  value: number;
  itemName: string;
  columnLabel: string;
  disabled: boolean;
  onChange: (quantity: number) => void;
}) => {
  const t = useTranslation();
  return (
    <Input
      size="sm"
      inputMode="numeric"
      value={String(value)}
      disabled={disabled}
      aria-label={t("attendees.create.quantityCellLabel", {
        item: itemName,
        column: columnLabel,
      })}
      onChange={(event) => onChange(parseQuantity(event.target.value))}
      onFocus={(event) => event.currentTarget.select()}
      className={cn(
        "mx-auto w-14 px-1 text-center tabular-nums shadow-none",
        value > 0 ? "font-medium text-foreground" : "text-text-4",
      )}
    />
  );
};

/**
 * Detail assigned-items allocation cell (read-mostly): the total quantity centered,
 * with a compact proportional status underline (green approved / amber pending /
 * blue requested) below it. An available zero cell shows a muted `0` and no
 * underline. While this exact cell's approved-quantity save is in flight, a small
 * spinner overlays the underline slot (fixed height → no layout shift) so it is
 * clear which item/date allocation is saving. Purely presentational — the table
 * wraps this in the popover trigger (which owns the selected-cell focus ring);
 * unavailable cells never reach here (the shell renders the dash).
 */
export const AllocationStatusCell = ({
  total,
  breakdown,
  saving = false,
}: {
  total: number;
  breakdown: AllocationStatusBreakdown;
  /** This cell's approved-quantity mutation is in flight. */
  saving?: boolean;
}) => {
  const t = useTranslation();
  // Idle empty cell → muted 0, no underline slot. (While saving, keep the slot
  // so the spinner has a stable place to render.)
  if (total === 0 && !saving) {
    return <span className="text-sm text-text-4 tabular-nums">0</span>;
  }
  return (
    <span className="flex flex-col items-center gap-1">
      <span
        className={cn(
          "text-sm tabular-nums",
          total > 0 ? "font-medium text-foreground" : "text-text-4",
        )}
      >
        {total}
      </span>
      {/* Fixed 3px slot: the underline at rest, or a spinner overlaid (absolute,
          so its larger size never shifts the number) while this cell saves. */}
      <span className="relative flex h-[3px] w-6 items-center justify-center">
        {saving ? (
          <Spinner
            className="absolute size-3 text-muted-foreground"
            aria-label={t("attendees.items.saving")}
          />
        ) : (
          <AllocationStatusBar breakdown={breakdown} variant="underline" />
        )}
      </span>
    </span>
  );
};
