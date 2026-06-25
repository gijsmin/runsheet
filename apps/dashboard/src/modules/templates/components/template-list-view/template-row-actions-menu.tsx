import { useTranslation } from "@runsheet/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  ArchiveIcon,
  CopyIcon,
  MoreHorizontalIcon,
  PencilIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";
import type { TemplateListRow } from "../types";

/**
 * Row kebab menu: Edit · Duplicate · Archive/Restore, then a separator and a
 * destructive Delete. Delete has no backend yet, so it renders disabled with a
 * reason (faithful to the design without wiring broken behavior).
 */
export const TemplateRowActionsMenu = ({
  row,
  onEdit,
  onDuplicate,
  onArchive,
  onRestore,
}: {
  row: TemplateListRow;
  onEdit: (id: string) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
}) => {
  const t = useTranslation();
  const isArchived = row.status === "ARCHIVED";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="grid size-7 place-items-center rounded text-text-3 hover:bg-muted hover:text-foreground"
            aria-label={t("templates.actions.rowMenuLabel")}
          />
        }
      >
        <MoreHorizontalIcon className="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={() => onEdit(row.id)}>
          <PencilIcon aria-hidden="true" />
          {t("templates.actions.edit")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onDuplicate(row.id)}>
          <CopyIcon aria-hidden="true" />
          {t("templates.actions.duplicate")}
        </DropdownMenuItem>
        {isArchived ? (
          <DropdownMenuItem onClick={() => onRestore(row.id)}>
            <RotateCcwIcon aria-hidden="true" />
            {t("templates.actions.restore")}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onClick={() => onArchive(row.id)}>
            <ArchiveIcon aria-hidden="true" />
            {t("templates.actions.archive")}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled
          title={t("templates.actions.deleteUnavailable")}
        >
          <Trash2Icon aria-hidden="true" />
          {t("templates.actions.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
