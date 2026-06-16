import { useTranslation } from "@runsheet/i18n";
import {
  BlockHeader,
  Surface,
} from "@/modules/attendees/components/attendee-detail-page/attendee-detail-page-blocks";
import { QuantityInputCell } from "@/modules/attendees/components/item-assignment/item-assignment-cells";
import {
  ItemAssignmentQuantityTable,
  type ItemAssignmentTableLabels,
} from "@/modules/attendees/components/item-assignment/item-assignment-table";
import {
  itemsCountLabel,
  unitsCountLabel,
} from "@/modules/attendees/lib/attendee-detail-item-counts";
import type { ItemAssignmentTable } from "@/modules/attendees/lib/item-assignment/item-assignment-table";

/**
 * Assigned items section: the quantity matrix with the staged total in the
 * header. When a multi-date event has no selected dates yet the table is
 * intentionally Item + Event only. No large search input by default.
 */
export const CreateAttendeeInitialItemsSection = ({
  table,
  disabled,
  datesPending,
  onChangeQuantity,
}: {
  table: ItemAssignmentTable;
  disabled: boolean;
  /** Multi-date event with no dates selected yet — drives the date hint. */
  datesPending: boolean;
  onChangeQuantity: (
    itemId: string,
    columnKey: string,
    quantity: number,
  ) => void;
}) => {
  const t = useTranslation();

  const items = itemsCountLabel(table.itemCount);
  const units = unitsCountLabel(table.unitCount);
  const itemsUnits = `${t(items.key, items.params)} · ${t(units.key, units.params)}`;
  const hasRows = table.rows.length > 0;
  const hasDateSpecificItems = table.rows.some((row) => row.supportsDates);

  const labels: ItemAssignmentTableLabels = {
    itemColumn: t("attendees.create.itemColumnLabel"),
    eventColumn: t("attendees.create.eventColumnLabel"),
    eventColumnSub: t("attendees.create.defaultColumnSub"),
    itemDateSpecific: t("attendees.create.itemDateSpecific"),
    showDayTooltip: t("attendees.create.showDayTooltip"),
    eventDateTooltip: t("attendees.create.eventDateTooltip"),
    cellUnavailable: t("attendees.create.cellUnavailable"),
  };

  return (
    <section className="w-full min-w-0">
      <BlockHeader
        title={t("attendees.items.sectionTitle")}
        action={<span className="text-text-3 text-xxs">{itemsUnits}</span>}
      />
      {datesPending && hasDateSpecificItems ? (
        // Subtle hint, not a heavy alert — the dates section owns validation.
        <p className="px-0.5 pb-2 text-text-3 text-xs">
          {t("attendees.create.selectDatesHint")}
        </p>
      ) : null}
      <Surface>
        {hasRows ? (
          <ItemAssignmentQuantityTable
            table={table}
            labels={labels}
            renderCell={({ cell, row, columnLabel }) => (
              <QuantityInputCell
                value={cell.value}
                itemName={row.name}
                columnLabel={columnLabel}
                disabled={disabled}
                onChange={(quantity) =>
                  onChangeQuantity(row.itemId, cell.columnKey, quantity)
                }
              />
            )}
          />
        ) : null}
      </Surface>
    </section>
  );
};
