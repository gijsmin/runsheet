import { useTranslation } from "@runsheet/i18n";
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { Fragment, type ReactNode } from "react";
import {
  AssignedItemRow,
  type AssignedItemRowDensity,
} from "@/modules/attendees/components/assigned-items/assigned-item-row";
import { eligibleCopyIdsForAction } from "@/modules/attendees/lib/assigned-items-approval";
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
  onApproveGroup,
  onDeclineGroup,
  onRevokeGroup,
  onRestoreGroup,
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
  onApproveGroup?: ((row: AssignedItemGroupRow) => void) | undefined;
  onDeclineGroup?: ((row: AssignedItemGroupRow) => void) | undefined;
  onRevokeGroup?: ((row: AssignedItemGroupRow) => void) | undefined;
  onRestoreGroup?: ((row: AssignedItemGroupRow) => void) | undefined;
}) => {
  const t = useTranslation();

  /**
   * Approval-lifecycle menu items for a row, gated by `canManageApprovals`.
   * Each is shown only when at least one copy is eligible for that transition,
   * so e.g. Restore appears only on rows containing revoked copies.
   */
  const renderApprovalItems = (row: AssignedItemGroupRow): ReactNode => {
    if (!(capabilities.canManageApprovals && canManage)) return null;
    const canApprove =
      onApproveGroup && eligibleCopyIdsForAction(row.copies, "approve").length;
    const canDecline =
      onDeclineGroup && eligibleCopyIdsForAction(row.copies, "decline").length;
    const canRevoke =
      onRevokeGroup && eligibleCopyIdsForAction(row.copies, "revoke").length;
    const canRestore =
      onRestoreGroup && eligibleCopyIdsForAction(row.copies, "restore").length;
    if (!(canApprove || canDecline || canRevoke || canRestore)) return null;
    return (
      <>
        {canApprove ? (
          <DropdownMenuItem onClick={() => onApproveGroup?.(row)}>
            {t("attendees.items.approve")}
          </DropdownMenuItem>
        ) : null}
        {canDecline ? (
          <DropdownMenuItem onClick={() => onDeclineGroup?.(row)}>
            {t("attendees.items.decline")}
          </DropdownMenuItem>
        ) : null}
        {canRevoke ? (
          <DropdownMenuItem onClick={() => onRevokeGroup?.(row)}>
            {t("attendees.items.revoke")}
          </DropdownMenuItem>
        ) : null}
        {canRestore ? (
          <DropdownMenuItem onClick={() => onRestoreGroup?.(row)}>
            {t("attendees.items.restore")}
          </DropdownMenuItem>
        ) : null}
      </>
    );
  };

  return (
    <div className="border-border-1 border-t">
      {rows.map((row) => {
        const isEditing = editingKey === row.key;
        const downloadable =
          capabilities.downloadEnabled && row.downloadableSummary
            ? () => onDownload?.(row)
            : undefined;
        const approvalItems = renderApprovalItems(row);
        const removeItem =
          canManage && onRemove ? (
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onRemove(row)}
            >
              {t("attendees.items.removeAssignment")}
            </DropdownMenuItem>
          ) : null;
        const moreMenu =
          approvalItems || removeItem ? (
            <>
              {approvalItems}
              {approvalItems && removeItem ? <DropdownMenuSeparator /> : null}
              {removeItem}
            </>
          ) : undefined;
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
              moreMenu={moreMenu}
            />
            {isEditing && editForm ? editForm : null}
          </Fragment>
        );
      })}
    </div>
  );
};
