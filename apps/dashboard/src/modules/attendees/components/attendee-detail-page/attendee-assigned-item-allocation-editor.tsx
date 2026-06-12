import { useTranslation } from "@runsheet/i18n";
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
  const t = useTranslation();
  if (removing)
    return (
      <span className="shrink-0 text-or text-status-red-fg">
        {t("attendees.detail.page.allocationWillRemove")}
      </span>
    );
  if (isNew)
    return (
      <span className="shrink-0 text-or text-brand">
        {t("attendees.detail.page.allocationNew")}
      </span>
    );
  if (dirty)
    return (
      <span className="shrink-0 text-or text-status-yellow-fg">
        {t("attendees.items.unsavedRow")}
      </span>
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
  const t = useTranslation();
  const label = allocation.eventDateLabel ?? t("attendees.items.quantityLabel");
  const pending = allocation.pendingCount > 0;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-border-1 border-t px-3 py-1.5 first:border-t-0">
      <span
        className={cn(
          "min-w-0 flex-1 truncate font-medium text-xs",
          removing ? "text-text-3 line-through" : "text-text-2",
        )}
      >
        {label}
      </span>
      {/* Status + staged-edit badge sit on the right, next to the quantity. */}
      <div className="flex shrink-0 items-center gap-x-2">
        {isNew ? null : (
          <span
            className={cn(
              "flex shrink-0 items-center gap-1 text-or",
              pending ? "text-status-yellow-fg" : "text-status-green-fg",
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                pending ? "bg-status-yellow" : "bg-status-green",
              )}
              aria-hidden="true"
            />
            {t(
              pending
                ? "attendees.detail.page.itemStatusPending"
                : "attendees.detail.page.itemStatusApproved",
            )}
          </span>
        )}
        <AllocationStateBadge removing={removing} isNew={isNew} dirty={dirty} />
        {canManage ? (
          <QuantityStepper
            value={value}
            onChange={onChange}
            min={0}
            disabled={disabled}
            size="sm"
            className="w-26 shrink-0"
          />
        ) : (
          <span className="shrink-0 font-medium text-foreground text-xs tabular-nums">
            {allocation.count}
          </span>
        )}
      </div>
    </div>
  );
};
