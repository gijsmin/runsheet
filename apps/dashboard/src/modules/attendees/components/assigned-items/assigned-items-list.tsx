import { useTranslation } from "@runsheet/i18n";
import { DropdownMenuItem } from "@runsheet/ui/components/ui/dropdown-menu";
import { Fragment, type ReactNode } from "react";
import {
  AssignedItemRow,
  type AssignedItemRowDensity,
} from "@/modules/attendees/components/assigned-items/assigned-item-row";
import {
  formatRowDateLabel,
  formatStatusSubline,
} from "@/modules/attendees/lib/assigned-items-display";
import type {
  AssignedItemGroupRow,
  AssignedItemsCapabilities,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Renders the flat grouped rows. On desktop the inline edit form is injected
 * directly below the row being edited (`editingKey` + `editForm`); mobile edits
 * happen in a bottom sheet owned by the tab, so `editForm` is omitted there.
 */
export const AssignedItemsList = ({
  rows,
  timezone,
  capabilities,
  density = "desktop",
  canManage,
  editingKey,
  editForm,
  onRowClick,
  onInspect,
  onDownload,
  onRemove,
}: {
  rows: readonly AssignedItemGroupRow[];
  timezone: string;
  capabilities: AssignedItemsCapabilities;
  density?: AssignedItemRowDensity | undefined;
  canManage: boolean;
  editingKey?: string | null | undefined;
  editForm?: ReactNode | undefined;
  onRowClick?: ((row: AssignedItemGroupRow) => void) | undefined;
  onInspect: (row: AssignedItemGroupRow) => void;
  onDownload?: ((row: AssignedItemGroupRow) => void) | undefined;
  onRemove?: ((row: AssignedItemGroupRow) => void) | undefined;
}) => {
  const t = useTranslation();

  return (
    <div className="border-border-1 border-t">
      {rows.map((row) => {
        const isEditing = editingKey === row.key;
        const downloadable =
          capabilities.downloadEnabled && row.downloadableSummary
            ? () => onDownload?.(row)
            : undefined;
        return (
          <Fragment key={row.key}>
            <AssignedItemRow
              row={row}
              density={density}
              selected={isEditing}
              dateLabel={formatRowDateLabel(row, timezone)}
              statusSubline={formatStatusSubline(
                row,
                capabilities,
                timezone,
                t,
              )}
              onRowClick={onRowClick ? () => onRowClick(row) : undefined}
              onInspect={() => onInspect(row)}
              onDownload={downloadable}
              downloadVariant={row.quantity > 1 ? "wide" : "icon"}
              moreMenu={
                canManage && onRemove ? (
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onRemove(row)}
                  >
                    {t("attendees.items.removeAssignment")}
                  </DropdownMenuItem>
                ) : undefined
              }
            />
            {isEditing && editForm ? editForm : null}
          </Fragment>
        );
      })}
    </div>
  );
};
