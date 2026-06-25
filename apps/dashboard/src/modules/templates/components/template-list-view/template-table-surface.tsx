import { useTranslation } from "@runsheet/i18n";
import {
  DataTable,
  type DataTableSorting,
  useDataTable,
} from "@runsheet/ui/data-table";
import { useMemo, useState } from "react";
import type { TemplateListRow } from "../types";
import {
  type TemplateTableSortKey,
  useTemplateTableColumns,
} from "./template-table-columns";

/**
 * Desktop templates table. Renders the generated DataTable (uppercase headers +
 * sort affordance built in); no virtualization or grouping — templates lists are
 * small and fetched whole. Empty / no-results / loading are handled one level up
 * so this surface always receives rows to render.
 */
export const TemplateTableSurface = ({
  rows,
  canManage,
  onSelect,
  onDuplicate,
  onArchive,
  onRestore,
}: {
  rows: readonly TemplateListRow[];
  canManage: boolean;
  onSelect: (id: string) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
}) => {
  const t = useTranslation();
  const [sorting, setSorting] = useState<
    DataTableSorting<TemplateTableSortKey> | undefined
  >(undefined);

  const columns = useTemplateTableColumns({
    canManage,
    onSelect,
    onDuplicate,
    onArchive,
    onRestore,
  });

  const sortedRows = useMemo(() => {
    if (!sorting) return rows;
    const sorted = [...rows].sort((a, b) => a.name.localeCompare(b.name));
    return sorting.direction === "desc" ? sorted.reverse() : sorted;
  }, [rows, sorting]);

  const table = useDataTable<TemplateListRow, TemplateTableSortKey>({
    name: t("templates.title"),
    rows: sortedRows,
    columns,
    totalCount: rows.length,
    getRowId: (row) => row.id,
    sorting,
    onSortingChange: setSorting,
    showHeader: true,
    // Override the generated table's `min-w-max` (tailwind-merge keeps the last
    // min-width) so a long, truncated description can't inflate one row's
    // intrinsic width and knock the columns out of alignment across rows. Header
    // padding is matched to the rows so the cells line up under the headers.
    headerClassName: "min-w-0 px-5",
    rowClassName: "min-w-0 items-center px-5",
    getRowProps: () => ({ className: "hover:bg-hover" }),
  });

  return (
    <DataTable.Root instance={table} variant="full" className="min-w-0 gap-0">
      <DataTable.Body>
        <DataTable.Table />
      </DataTable.Body>
    </DataTable.Root>
  );
};
