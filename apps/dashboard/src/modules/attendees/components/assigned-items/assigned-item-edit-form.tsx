import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { useMemo, useState } from "react";
import { EventDateSelectorSingle } from "@/modules/attendees/components/assigned-items/event-date-selector";
import { ItemSelector } from "@/modules/attendees/components/assigned-items/item-selector";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";
import { computeAssignmentDelta } from "@/modules/attendees/lib/assigned-items-orchestration";
import type { AssignmentIntent } from "@/modules/attendees/lib/assigned-items-orchestration";
import type {
  AssignableItemOption,
  AssignedItemGroupRow,
  AssignedItemsCapabilities,
  EventDateRangeOption,
} from "@/modules/attendees/lib/assigned-items-types";

export type EditSubmit = {
  itemId: string;
  eventDateId: string | null;
  quantity: number;
};

/**
 * Inline edit form for a single grouped assignment (matches `items-tab.edit` /
 * `add-date`). Quantity stepper + item selector on one row, an adaptive date
 * control, a live delta line, and Cancel / Save / (gated) Save & approve.
 * Computes the delta for the live copy but defers mutations to `onSubmit`.
 */
export const AssignedItemEditForm = ({
  row,
  eligibleItems,
  ranges,
  capabilities,
  approvalEnabled,
  busy = false,
  layout = "desktop",
  onCancel,
  onRemove,
  onSubmit,
}: {
  row: AssignedItemGroupRow;
  eligibleItems: readonly AssignableItemOption[];
  ranges?: readonly EventDateRangeOption[] | undefined;
  capabilities: AssignedItemsCapabilities;
  approvalEnabled: boolean;
  busy?: boolean | undefined;
  layout?: "desktop" | "mobile" | undefined;
  onCancel: () => void;
  onRemove: () => void;
  onSubmit: (submit: EditSubmit, intent: AssignmentIntent) => void;
}) => {
  const t = useTranslation();

  const currentItemOption = useMemo<AssignableItemOption>(() => {
    const match = eligibleItems.find((item) => item.id === row.item.id);
    if (match) return match;
    const fallback: AssignableItemOption = {
      id: row.item.id,
      name: row.item.name,
      category: row.item.category,
      icon: row.item.icon ?? null,
      color: row.item.color ?? null,
      supportsDates: row.eventDate !== null,
      dates: row.eventDate
        ? [
            {
              id: row.eventDate.id,
              label: row.eventDate.name ?? row.eventDate.id,
            },
          ]
        : [],
    };
    return fallback;
  }, [eligibleItems, row]);

  const [selectedItem, setSelectedItem] =
    useState<AssignableItemOption>(currentItemOption);
  const [quantity, setQuantity] = useState(row.quantity);
  const [selectedDateId, setSelectedDateId] = useState<string | null>(
    row.eventDate?.id ?? null,
  );

  const dateOptions = selectedItem.dates;

  const delta = useMemo(
    () =>
      computeAssignmentDelta({
        current: {
          itemId: row.item.id,
          eventDateId: row.eventDate?.id ?? null,
          copies: row.copies,
        },
        desired: {
          itemId: selectedItem.id,
          eventDateId: selectedItem.supportsDates ? selectedDateId : null,
          quantity,
        },
        intent: "save",
        approvalEnabled,
      }),
    [row, selectedItem, selectedDateId, quantity, approvalEnabled],
  );

  const submit = (intent: AssignmentIntent) =>
    onSubmit(
      {
        itemId: selectedItem.id,
        eventDateId: selectedItem.supportsDates ? selectedDateId : null,
        quantity,
      },
      intent,
    );

  const showApproveNew =
    capabilities.canApproveAssignments &&
    delta.addedCount > 0 &&
    delta.newCopyStatus === "PENDING";

  const dirty = delta.kind !== "none";

  return (
    <div
      className={
        layout === "mobile"
          ? "px-4 py-3"
          : "border-border-1 border-b bg-surface-2 px-4 py-3.5"
      }
    >
      <div className="grid gap-3">
        <div className="grid grid-cols-[88px_minmax(0,1fr)] items-start gap-x-4 gap-y-1">
          <span className="pt-2 text-[11px] text-text-3">
            {t("attendees.items.assignmentLabel")}
          </span>
          <div className="grid gap-1.5">
            <div className="flex items-center gap-2">
              <QuantityStepper
                value={quantity}
                min={0}
                onChange={setQuantity}
                disabled={busy}
              />
              <div className="min-w-0 flex-1">
                <ItemSelector
                  items={eligibleItems}
                  value={selectedItem}
                  disabled={busy}
                  onChange={(next) => {
                    if (!next) return;
                    setSelectedItem(next);
                    if (
                      !next.dates.some((date) => date.id === selectedDateId)
                    ) {
                      setSelectedDateId(null);
                    }
                  }}
                />
              </div>
            </div>
            <DeltaLine
              delta={delta}
              itemName={selectedItem.name}
              showPendingSuffix={delta.newCopyStatus === "PENDING"}
            />
          </div>
        </div>

        {selectedItem.supportsDates && dateOptions.length > 0 ? (
          <div className="grid grid-cols-[88px_minmax(0,1fr)] items-start gap-x-4">
            <span className="pt-1.5 text-[11px] text-text-3">
              {t("attendees.items.dateFieldLabel")}
            </span>
            <EventDateSelectorSingle
              dates={dateOptions}
              ranges={ranges}
              disabled={busy}
              value={selectedDateId}
              onChange={setSelectedDateId}
            />
          </div>
        ) : null}
      </div>

      <div className="mt-3.5 flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={onRemove}
          className="text-status-red-fg hover:bg-status-red-soft hover:text-status-red-fg"
        >
          {t("attendees.items.removeAssignment")}
        </Button>
        <span className="flex-1" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={onCancel}
        >
          {t("attendees.items.cancel")}
        </Button>
        {showApproveNew ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => submit("saveAndApproveNew")}
          >
            {delta.addedCount > 1
              ? t("attendees.items.saveApproveNewPlural")
              : t("attendees.items.saveApproveNew")}
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          disabled={busy || !dirty}
          onClick={() => submit("save")}
        >
          {t("attendees.items.save")}
        </Button>
      </div>
    </div>
  );
};

const DeltaLine = ({
  delta,
  itemName,
  showPendingSuffix,
}: {
  delta: ReturnType<typeof computeAssignmentDelta>;
  itemName: string;
  showPendingSuffix: boolean;
}) => {
  const t = useTranslation();
  if (delta.kind === "none") return null;

  if (delta.kind === "remove") {
    return (
      <p className="text-[11px] text-text-3">
        {t("attendees.items.deltaRemoving", {
          count: delta.removedCount,
          name: itemName,
        })}
        {delta.requiresConfirmation ? (
          <span className="ml-1 text-status-yellow-fg">
            {t("attendees.items.deltaIssuedWarning")}
          </span>
        ) : null}
      </p>
    );
  }

  // add or replace → describe the new copies.
  return (
    <p className="text-[11px] text-text-3">
      {t("attendees.items.deltaAdding", {
        count: delta.addedCount,
        name: itemName,
      })}
      {showPendingSuffix ? (
        <span className="ml-1 text-text-3">
          ·{" "}
          {delta.addedCount > 1
            ? t("attendees.items.deltaAddingPendingSuffixPlural")
            : t("attendees.items.deltaAddingPendingSuffix")}
        </span>
      ) : null}
    </p>
  );
};
