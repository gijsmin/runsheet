import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { useCallback, useMemo, useState } from "react";
import { AllocationCellPopover } from "@/modules/attendees/components/item-assignment/allocation-cell-popover";
import {
  AssignedItemsAllocationTable,
  type ItemAssignmentTableLabels,
} from "@/modules/attendees/components/item-assignment/item-assignment-table";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import {
  itemsCountLabel,
  unitsCountLabel,
} from "@/modules/attendees/lib/attendee-detail-item-counts";
import {
  type AllocationCell,
  buildAssignedItemsAllocationMatrix,
} from "@/modules/attendees/lib/item-assignment/allocation-matrix";
import { mergeAssignableItemRows } from "@/modules/attendees/lib/item-assignment/detail-item-assignment";
import type {
  ItemAssignmentColumn,
  ItemAssignmentRow,
} from "@/modules/attendees/lib/item-assignment/item-assignment-table";
import { BlockHeader, Surface } from "./attendee-detail-page-blocks";
import type {
  AttendeeDetailData,
  AttendeeDetailItemEditing,
} from "./attendee-detail-view-model";
import { AttendeeItemsMatrixRowMenu } from "./attendee-items-matrix-row-menu";

/**
 * Assigned-items allocation matrix — the attendee's first-class item workflow on
 * the main detail page. Rows are every item the attendee can be assigned (plus
 * any already-assigned item missing from the eligible catalog); columns are the
 * EVENT (no-date) column + the attendee's event dates. Each cell shows its total
 * quantity with a compact status underline (green approved / amber pending /
 * blue requested); clicking an available cell opens a popover with the breakdown,
 * a live per-unit "Approved quantity" stepper, and status-scoped actions. A quiet
 * per-row menu handles whole-item actions; the footer shows the allocated total.
 * There is no separate "assign" button — every assignable item is already a row,
 * so assigning is just raising a cell's quantity from 0 via its popover stepper.
 * `requested` is modelled but always 0 for live data (no backend source yet) —
 * non-zero only in stories. Read-only viewers (no `item.approve`) get the same
 * matrix + popover breakdown without actions.
 *
 * The section carries the stable `id="assigned-items"` anchor so other surfaces
 * (history/activity/check-in/reports) can deep-link or scroll to it.
 */
export const AttendeeAssignedItemsSection = ({
  data,
  items,
  eventDateOptions,
  eventDateIds,
  itemEditing,
  className,
}: {
  data: AttendeeDetailData;
  /** All items the attendee can be assigned (the eligible catalog) — the matrix rows. */
  items: readonly AssignableItemOption[];
  /** Event dates as selector options; the matrix filters these to `eventDateIds`. */
  eventDateOptions: readonly EventDateOption[];
  /** The attendee's attended event date ids — the matrix's date columns. */
  eventDateIds: readonly string[];
  itemEditing?: AttendeeDetailItemEditing | undefined;
  className?: string | undefined;
}) => {
  const t = useTranslation();
  const [openCellKey, setOpenCellKey] = useState<string | null>(null);

  const groups = data.assignedItems;
  const rows = useMemo(
    () => mergeAssignableItemRows(items, groups),
    [items, groups],
  );
  // Live builder passes no `requestedByCell`, so requested is 0 everywhere.
  const matrix = useMemo(
    () =>
      buildAssignedItemsAllocationMatrix({
        groups,
        items: rows,
        eventDateOptions,
        selectedDateIds: eventDateIds,
      }),
    [groups, rows, eventDateOptions, eventDateIds],
  );

  const groupByItemId = useMemo(
    () => new Map(groups.map((group) => [group.itemId, group])),
    [groups],
  );

  const canManage = itemEditing?.canManage ?? false;
  const canApprove = itemEditing?.canApprove ?? false;
  const canIssue = itemEditing?.canIssue ?? false;
  // One mutation runs at a time; `busyGroupKey` holds whichever control (group
  // or cell) is in flight.
  const busyKey = itemEditing?.busyGroupKey ?? null;

  const labels: ItemAssignmentTableLabels = useMemo(
    () => ({
      itemColumn: t("attendees.create.itemColumnLabel"),
      eventColumn: t("attendees.create.eventColumnLabel"),
      eventColumnSub: t("attendees.create.defaultColumnSub"),
      quantityColumn: t("attendees.items.quantityLabel"),
      itemDateSpecific: t("attendees.create.itemDateSpecific"),
      showDayTooltip: t("attendees.create.showDayTooltip"),
      eventDateTooltip: t("attendees.create.eventDateTooltip"),
      cellUnavailable: t("attendees.create.cellUnavailable"),
    }),
    [t],
  );

  const { itemCount, unitCount } = matrix.table;
  const { approved, pending, requested } = matrix.statusTotals;
  const itemsLbl = itemsCountLabel(itemCount);
  const unitsLbl = unitsCountLabel(unitCount);
  const itemsText = t(itemsLbl.key, itemsLbl.params);
  const unitsText = t(unitsLbl.key, unitsLbl.params);

  const hasRows = matrix.table.rows.length > 0;
  const emptyLabel =
    canManage && items.length === 0
      ? t("attendees.items.noEligibleItems")
      : t("attendees.detail.page.itemsEmpty");

  // Stable callbacks (deps exclude openCellKey/busyKey) so opening a cell or a
  // save spinner re-renders only the affected row, not the whole matrix.
  const cellAriaLabel = useCallback(
    ({ row, columnLabel }: { row: ItemAssignmentRow; columnLabel: string }) =>
      t("attendees.items.cellAria", { item: row.name, column: columnLabel }),
    [t],
  );

  const renderRowAccessory = useMemo(
    () =>
      itemEditing
        ? (row: ItemAssignmentRow) => {
            const group = groupByItemId.get(row.itemId);
            return group ? (
              <AttendeeItemsMatrixRowMenu group={group} editing={itemEditing} />
            ) : null;
          }
        : undefined,
    [itemEditing, groupByItemId],
  );

  const renderCellPopover = useCallback(
    ({
      cell,
      row,
      column,
      saving,
    }: {
      cell: AllocationCell;
      row: ItemAssignmentRow;
      column: ItemAssignmentColumn;
      saving: boolean;
    }) => (
      <AllocationCellPopover
        cell={cell}
        row={row}
        column={column}
        canApprove={canApprove}
        canIssue={canIssue}
        busy={saving}
        onApprove={(ids) => {
          void itemEditing?.onApproveRecords(cell.key, ids);
        }}
        onDecline={(ids) => {
          void itemEditing?.onDeclineRecords(cell.key, ids);
        }}
        onRevoke={(ids) => {
          void itemEditing?.onRevokeRecords(cell.key, ids);
        }}
        onIssue={(ids) => {
          void itemEditing?.onIssueRecords(cell.key, ids);
        }}
        onApproveAndIssue={(ids) => {
          void itemEditing?.onApproveAndIssueRecords(cell.key, ids);
        }}
        onUndoIssue={(ids) => {
          void itemEditing?.onUndoIssueRecords(cell.key, ids);
        }}
        onSetApprovedQuantity={(target) =>
          itemEditing
            ? itemEditing.onSetApprovedQuantity(cell.key, {
                itemId: cell.itemId,
                eventDateId: cell.eventDateId,
                approvedIds: cell.records
                  .filter((record) => record.status === "APPROVED")
                  .map((record) => record.id),
                // Issued copies are locked — only unissued approved copies may be revoked.
                revocableIds: cell.records
                  .filter(
                    (record) =>
                      record.status === "APPROVED" && record.issuedAt == null,
                  )
                  .map((record) => record.id),
                target,
              })
            : Promise.resolve(true)
        }
        onClose={() => setOpenCellKey(null)}
      />
    ),
    [canApprove, canIssue, itemEditing],
  );

  return (
    <section id="assigned-items" className={cn("w-full min-w-0", className)}>
      <div className="w-full min-w-0">
        <BlockHeader
          title={t("attendees.items.sectionTitle")}
          count={matrix.table.rows.length || undefined}
          action={
            hasRows && unitCount > 0 ? (
              <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-0.5 text-text-3 text-xxs tabular-nums">
                <span>{`${itemsText} · ${unitsText}`}</span>
                <span>
                  {t("attendees.detail.page.itemsStatusSummary", {
                    approved,
                    pending,
                    requested,
                  })}
                </span>
              </div>
            ) : undefined
          }
        />
        {hasRows ? (
          <Surface>
            <div className="overflow-x-auto">
              <AssignedItemsAllocationTable
                mode="detail"
                table={matrix.table}
                labels={labels}
                cells={matrix.cells}
                openCellKey={openCellKey}
                onOpenCellChange={setOpenCellKey}
                savingCellKey={busyKey}
                cellAriaLabel={cellAriaLabel}
                renderRowAccessory={renderRowAccessory}
                renderCellPopover={renderCellPopover}
              />
            </div>
            <div className="flex items-center gap-3 border-border-1 border-t px-3.5 py-2.5">
              <span className="text-text-3 text-xs tabular-nums">
                {t("attendees.items.allocatedAcrossItems", {
                  units: unitsText,
                  items: itemsText,
                })}
              </span>
            </div>
          </Surface>
        ) : (
          <Surface>
            <div className="px-3.5 py-6 text-center text-text-3 text-xs">
              {emptyLabel}
            </div>
          </Surface>
        )}
      </div>
    </section>
  );
};
