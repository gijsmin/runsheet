import { useTranslation } from "@runsheet/i18n";
import { CheckIcon } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { AssignmentActions } from "@/modules/attendees/components/assigned-items/assignment-actions";
import { EventDateSelectorSingle } from "@/modules/attendees/components/assigned-items/event-date-selector";
import { ItemSelector } from "@/modules/attendees/components/assigned-items/item-selector";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";
import type { AssignmentIntent } from "@/modules/attendees/lib/assigned-items-orchestration";
import {
  computeAssignmentDelta,
  resolveAssignmentEditDate,
} from "@/modules/attendees/lib/assigned-items-orchestration";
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
 * Compact uppercase field label, matching the create-attendee pane
 * (`create-pane-identity-section`). Rendered above its control, not inline.
 */
const FIELD_LABEL_CLASS =
  "text-or font-medium uppercase tracking-[0.06em] text-text-3";

/**
 * Inline edit form for a single grouped assignment (matches `items-tab.edit` /
 * `add-date`). Item selector + a narrow, secondary quantity stepper on one row
 * under a stacked label, an adaptive date control, and Cancel / Save / (gated)
 * Save & approve. Only the controls needed
 * to make the change — the resulting status shows in the item row after saving.
 * Computes the delta for the Save-enabled / approve gating but defers mutations
 * to `onSubmit`.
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
  const isMobile = layout === "mobile";
  const groupId = useId();
  const assignmentLabelId = `${groupId}-assignment`;
  const dateLabelId = `${groupId}-date`;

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
  const dateState = useMemo(
    () =>
      resolveAssignmentEditDate({
        supportsDates: selectedItem.supportsDates,
        dates: dateOptions,
        selectedDateId,
      }),
    [selectedItem.supportsDates, dateOptions, selectedDateId],
  );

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
          eventDateId: dateState.eventDateId,
          quantity,
        },
        intent: "save",
        approvalEnabled,
      }),
    [row, selectedItem.id, dateState.eventDateId, quantity, approvalEnabled],
  );

  const submit = (intent: AssignmentIntent) => {
    if (dateState.error) return;
    onSubmit(
      {
        itemId: selectedItem.id,
        eventDateId: dateState.eventDateId,
        quantity,
      },
      intent,
    );
  };

  const showApproveNew =
    capabilities.canApproveAssignments &&
    delta.addedCount > 0 &&
    delta.newCopyStatus === "PENDING";

  const dirty = delta.kind !== "none";

  const stepperEl = (
    <QuantityStepper
      value={quantity}
      min={0}
      onChange={setQuantity}
      disabled={busy}
      size="sm"
      className="w-[6.5rem]"
    />
  );
  const itemSelectorEl = (
    <ItemSelector
      size="sm"
      items={eligibleItems}
      value={selectedItem}
      disabled={busy}
      onChange={(next) => {
        if (!next) return;
        setSelectedItem(next);
        const nextDateState = resolveAssignmentEditDate({
          supportsDates: next.supportsDates,
          dates: next.dates,
          selectedDateId,
        });
        setSelectedDateId(nextDateState.eventDateId);
      }}
    />
  );

  return (
    <div className="border-border-1 border-b bg-surface px-4 py-3.5">
      <div className="grid gap-4">
        {/* ASSIGNMENT — the item selector (primary, fills the row) and a narrow,
            secondary quantity stepper share one row; the label sits above, the
            same stacked rhythm as the create-attendee pane. */}
        <div
          role="group"
          aria-labelledby={assignmentLabelId}
          className="grid gap-1.5"
        >
          <span id={assignmentLabelId} className={FIELD_LABEL_CLASS}>
            {t("attendees.items.assignmentLabel")}
          </span>
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">{itemSelectorEl}</div>
            {stepperEl}
          </div>
        </div>

        {/* DATE — same label-above-control rhythm; chips are the shared create-flow
            control (EventDateSelectorSingle). */}
        {selectedItem.supportsDates && dateOptions.length > 0 ? (
          <div
            role="group"
            aria-labelledby={dateLabelId}
            className="grid gap-1.5"
          >
            <span id={dateLabelId} className={FIELD_LABEL_CLASS}>
              {t("attendees.items.dateFieldLabel")}
            </span>
            <EventDateSelectorSingle
              dates={dateOptions}
              ranges={ranges}
              disabled={busy}
              value={dateState.eventDateId}
              onChange={setSelectedDateId}
            />
            {dateState.error === "dateRequired" ? (
              <p className="text-[11px] text-status-red-fg">
                {t("attendees.items.errors.dateRequired")}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Shared footer cluster. "Save & approve" stays desktop-only —
          the mobile sheet keeps Remove · Cancel · Save (per design); approval is
          capability-gated off in production regardless. */}
      <AssignmentActions
        className="mt-4"
        busy={busy}
        destructive={{
          label: isMobile
            ? t("attendees.items.remove")
            : t("attendees.items.removeAssignment"),
          onClick: onRemove,
        }}
        cancel={{ label: t("attendees.items.cancel"), onClick: onCancel }}
        secondary={
          showApproveNew && !isMobile
            ? {
                label: t("attendees.items.saveApproveNew"),
                onClick: () => submit("saveAndApproveNew"),
                disabled: dateState.error !== null,
              }
            : undefined
        }
        secondaryIcon={<CheckIcon data-icon="inline-start" aria-hidden />}
        primaryIcon={<CheckIcon data-icon="inline-start" aria-hidden />}
        primary={{
          label: t("attendees.items.save"),
          onClick: () => submit("save"),
          disabled: !dirty || dateState.error !== null,
        }}
      />
    </div>
  );
};
