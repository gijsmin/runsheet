import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import type { AssignedItemAllocation } from "./attendee-detail-view-model";

/**
 * Read-only collapsed-row chips: one `${count}× ${date}` pill per date allocation
 * (just `${count}×` for the not-date-specific allocation). Styling mirrors the
 * orphaned `assigned-item-allocation-chips.tsx`. Display only — expansion is owned
 * by the parent row's toggle, so chips carry no click handlers. Root is a `<span>`
 * (valid phrasing content inside the row's toggle `<button>`).
 */
const OVERVIEW_ALLOCATION_CHIP_CAP = 4;

const CHIP_CLASS =
  "inline-flex h-5.5 items-center rounded-md border px-1.5 font-medium text-or leading-none tabular-nums";

export const AssignedItemAllocationChips = ({
  allocations,
  showAll = false,
  className,
}: {
  allocations: readonly AssignedItemAllocation[];
  /** Items tab shows every chip; overview caps + appends "+N more". */
  showAll?: boolean;
  className?: string;
}) => {
  const t = useTranslation();
  if (allocations.length === 0) return null;
  const visible = showAll
    ? allocations
    : allocations.slice(0, OVERVIEW_ALLOCATION_CHIP_CAP);
  const moreCount = allocations.length - visible.length;

  return (
    <span className={cn("flex flex-wrap items-center gap-1", className)}>
      {visible.map((allocation) => {
        const pending = allocation.pendingCount > 0;
        const label = allocation.eventDateLabel
          ? `${allocation.count}× ${allocation.eventDateLabel}`
          : `${allocation.count}×`;
        return (
          <span
            key={allocation.allocationKey}
            className={cn(
              CHIP_CLASS,
              pending
                ? "border-status-yellow-soft bg-status-yellow-soft/50 text-status-yellow-fg"
                : "border-border-2 bg-surface text-text-2",
            )}
          >
            {label}
          </span>
        );
      })}
      {moreCount > 0 ? (
        <span className="px-0.5 text-or text-text-3">
          {t("attendees.items.chipMore", { count: moreCount })}
        </span>
      ) : null}
    </span>
  );
};
