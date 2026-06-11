import { cn } from "@runsheet/ui/lib/utils";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";
import type { AssignedItemAllocation } from "./attendee-detail-view-model";

/**
 * One line in the expanded row editor: a date allocation's label + status, with
 * a `QuantityStepper` (when manageable) for its staged active-copy count. The
 * parent expanded editor owns the draft value + dirty state; setting the value to
 * 0 removes that allocation on save.
 */
export const AssignedItemAllocationEditor = ({
  allocation,
  value,
  dirty,
  canManage,
  disabled,
  onChange,
}: {
  allocation: AssignedItemAllocation;
  value: number;
  dirty: boolean;
  canManage: boolean;
  disabled: boolean;
  onChange: (next: number) => void;
}) => {
  const label = allocation.eventDateLabel ?? "Quantity";
  const pending = allocation.pendingCount > 0;
  return (
    <div className="flex items-center gap-3 border-border-1 border-t px-3 py-2 first:border-t-0">
      <div className="min-w-0 flex-1">
        <span className="font-medium text-[13px] text-text-2">{label}</span>
        {dirty ? (
          <span className="ml-2 text-[11px] text-status-yellow-fg">
            Unsaved
          </span>
        ) : null}
      </div>
      <span
        className={cn(
          "text-[11px]",
          pending ? "text-status-yellow-fg" : "text-text-3",
        )}
      >
        {pending ? "Pending" : "Approved"}
      </span>
      {canManage ? (
        <QuantityStepper
          value={value}
          onChange={onChange}
          min={0}
          disabled={disabled}
          size="sm"
          className="w-[6.5rem]"
        />
      ) : (
        <span className="font-medium text-foreground text-sm tabular-nums">
          {allocation.count}
        </span>
      )}
    </div>
  );
};
