import { cn } from "@runsheet/ui/lib/utils";
import type { AssignedItemAllocation } from "./attendee-detail-view-model";

/**
 * A compact read-state allocation pill: `{count}× {date}` for one date
 * allocation of a grouped item. Styling mirrors the existing
 * `assigned-item-allocation-chips.tsx`. When `onEdit` is provided the chip is a
 * button that opens the inline quantity editor; otherwise it is static. The
 * not-date-specific allocation shows just `{count}×`.
 */
const CHIP_CLASS =
  "inline-flex h-[22px] items-center rounded-md border px-1.5 font-medium text-[11px] leading-none tabular-nums transition-colors";

export const AssignedItemAllocationChip = ({
  allocation,
  onEdit,
}: {
  allocation: AssignedItemAllocation;
  onEdit?: (() => void) | undefined;
}) => {
  const pending = allocation.pendingCount > 0;
  const label = allocation.eventDateLabel
    ? `${allocation.count}× ${allocation.eventDateLabel}`
    : `${allocation.count}×`;
  const className = cn(
    CHIP_CLASS,
    pending
      ? "border-status-yellow-soft bg-status-yellow-soft/50 text-status-yellow-fg"
      : "border-border-2 bg-surface text-text-2",
    onEdit && "cursor-pointer hover:bg-hover",
  );

  if (!onEdit) {
    return <span className={className}>{label}</span>;
  }
  return (
    <button
      type="button"
      className={className}
      aria-label={`Edit quantity for ${allocation.eventDateLabel ?? "this item"}`}
      onClick={onEdit}
    >
      {label}
    </button>
  );
};
