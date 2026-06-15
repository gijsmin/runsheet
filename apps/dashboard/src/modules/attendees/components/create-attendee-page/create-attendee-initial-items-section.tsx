import { useTranslation } from "@runsheet/i18n";
import {
  BlockHeader,
  Surface,
} from "@/modules/attendees/components/attendee-detail-page/attendee-detail-page-blocks";
import { InitialItemsQuantityTable } from "@/modules/attendees/components/create-attendee-page/initial-items-quantity-table";
import {
  itemsCountLabel,
  unitsCountLabel,
} from "@/modules/attendees/lib/attendee-detail-item-counts";
import type { InitialItemsTable } from "@/modules/attendees/lib/create-attendee-items-table";

/**
 * Assigned items section: the quantity matrix with the staged total in the
 * header. Shows the date-specific hint when a multi-date event has no selected
 * dates yet (so the table is intentionally Item + Event only). No large search
 * input by default.
 */
export const CreateAttendeeInitialItemsSection = ({
  table,
  showDateHint,
  disabled,
  onChangeQuantity,
}: {
  table: InitialItemsTable;
  /** Multi-date event with no selected dates → date-specific items are hidden. */
  showDateHint: boolean;
  disabled: boolean;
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
  const hasRows = table.groups.length > 0;

  return (
    <section className="w-full min-w-0">
      <BlockHeader
        title={t("attendees.items.sectionTitle")}
        action={<span className="text-text-3 text-xxs">{itemsUnits}</span>}
      />
      <Surface>
        {hasRows ? (
          <InitialItemsQuantityTable
            table={table}
            disabled={disabled}
            onChangeQuantity={onChangeQuantity}
          />
        ) : null}

        {showDateHint ? (
          <p className="px-3.5 py-3 text-text-3 text-xs">
            {t("attendees.create.dateItemsHint")}
          </p>
        ) : null}
      </Surface>
    </section>
  );
};
