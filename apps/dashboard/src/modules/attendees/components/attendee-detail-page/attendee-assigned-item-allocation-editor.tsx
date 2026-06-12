import { cn } from "@runsheet/ui/lib/utils";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";
import type { AssignedItemAllocation } from "./attendee-detail-view-model";

/** The staged-edit badge for one allocation line. */
const AllocationStateBadge = ({
  removing,
  isNew,
  dirty,
}: {
  removing: boolean;
  isNew: boolean;
  dirty: boolean;
}) => {
  if (removing)
    return (
      <span className="shrink-0 text-or text-status-red-fg">Will remove</span>
    );
  if (isNew) return <span className="shrink-0 text-or text-brand">New</span>;
  if (dirty)
    return (
      <span className="shrink-0 text-or text-status-yellow-fg">Unsaved</span>
    );
  return null;
};

/**
 * One line in the expanded row editor: a date allocation's label + status, with
 * a `QuantityStepper` (when manageable) for its staged active-copy count. The
 * parent expanded editor owns the draft value + dirty state; setting the value to
 * 0 removes that allocation on save (`removing`), and `isNew` marks a staged
 * Add date(s) row.
 */
export const AssignedItemAllocationEditor = ({
  allocation,
  value,
  dirty,
  removing = false,
  isNew = false,
  canManage,
  disabled,
  onChange,
}: {
  allocation: AssignedItemAllocation;
  value: number;
  dirty: boolean;
  /** Existing allocation staged to 0 — removed on save, shown as "Will remove". */
  removing?: boolean;
  /** Staged Add date(s) row (no copies yet) — shown as "New". */
  isNew?: boolean;
  canManage: boolean;
  disabled: boolean;
  onChange: (next: number) => void;
}) => {
  const label = allocation.eventDateLabel ?? "Quantity";
  const pending = allocation.pendingCount > 0;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-border-1 border-t px-3.5 py-1.5 first:border-t-0">
      <div className="flex min-w-0 flex-1 items-center gap-x-2">
        <span
          className={cn(
            "truncate font-medium text-xs",
            removing ? "text-text-3 line-through" : "text-text-2",
          )}
        >
          {label}
        </span>
        {isNew ? null : (
          <span
            className={cn(
              "shrink-0 text-or",
              pending ? "text-status-yellow-fg" : "text-text-3",
            )}
          >
            {pending ? "Pending" : "Approved"}
          </span>
        )}
        <AllocationStateBadge removing={removing} isNew={isNew} dirty={dirty} />
      </div>
      {canManage ? (
        <QuantityStepper
          value={value}
          onChange={onChange}
          min={0}
          disabled={disabled}
          size="sm"
          className="w-[6.5rem] shrink-0"
        />
      ) : (
        <span className="shrink-0 font-medium text-foreground text-xs tabular-nums">
          {allocation.count}
        </span>
      )}
    </div>
  );
};
