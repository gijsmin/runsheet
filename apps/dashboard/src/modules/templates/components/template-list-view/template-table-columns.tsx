import { useTranslation } from "@runsheet/i18n";
import type { DataTableColumnDef } from "@runsheet/ui/data-table";
import { useMemo } from "react";
import type { TemplateListRow } from "../types";
import { TemplateLastEditedCell } from "./template-last-edited-cell";
import { TemplateRowActionsMenu } from "./template-row-actions-menu";
import { TemplateStatusBadge } from "./template-status-badge";
import { TemplateTypeBadge } from "./template-type-badge";
import { TemplateTypeTile } from "./template-type-tile";
import { TemplateUsedByCell } from "./template-used-by-cell";

/** Templates list is only sortable by name (the TEMPLATE column). */
export type TemplateTableSortKey = "name";

export type TemplateTableHandlers = {
  canManage: boolean;
  onSelect: (id: string) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
};

/**
 * Column definitions for the desktop templates table. The TEMPLATE cell holds
 * the only interactive control (the name button) so the row never nests a button
 * inside a button alongside the kebab menu.
 */
export const useTemplateTableColumns = ({
  canManage,
  onSelect,
  onDuplicate,
  onArchive,
  onRestore,
}: TemplateTableHandlers): DataTableColumnDef<
  TemplateListRow,
  TemplateTableSortKey
>[] => {
  const t = useTranslation();

  return useMemo(
    () => [
      {
        id: "template",
        header: t("templates.list.columns.template"),
        sortable: true,
        sortKey: "name",
        width: "minmax(16rem,2.4fr)",
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-3">
            <TemplateTypeTile type={row.type} size="sm" />
            <button
              type="button"
              className="min-w-0 text-left"
              onClick={() => onSelect(row.id)}
            >
              <span className="block truncate font-medium text-sm text-text-1">
                {row.name}
              </span>
              {row.description ? (
                <span className="block truncate text-text-3 text-xs">
                  {row.description}
                </span>
              ) : null}
            </button>
          </div>
        ),
      },
      {
        id: "type",
        header: t("templates.list.columns.type"),
        width: "minmax(8rem,1fr)",
        cell: ({ row }) => <TemplateTypeBadge type={row.type} />,
      },
      {
        id: "status",
        header: t("templates.list.columns.status"),
        width: "minmax(6rem,0.8fr)",
        cell: ({ row }) => <TemplateStatusBadge status={row.status} />,
      },
      {
        id: "usedBy",
        header: t("templates.list.columns.usedBy"),
        width: "minmax(8rem,1.4fr)",
        cell: ({ row }) => <TemplateUsedByCell usedBy={row.usedBy} />,
      },
      {
        id: "lastEdited",
        header: t("templates.list.columns.lastEdited"),
        width: "minmax(6rem,0.9fr)",
        cell: ({ row }) => <TemplateLastEditedCell value={row.updatedAt} />,
      },
      {
        id: "actions",
        header: "",
        width: "3rem",
        align: "right",
        cell: ({ row }) =>
          canManage ? (
            <TemplateRowActionsMenu
              row={row}
              onEdit={onSelect}
              onDuplicate={onDuplicate}
              onArchive={onArchive}
              onRestore={onRestore}
            />
          ) : null,
      },
    ],
    [t, canManage, onSelect, onDuplicate, onArchive, onRestore],
  );
};
