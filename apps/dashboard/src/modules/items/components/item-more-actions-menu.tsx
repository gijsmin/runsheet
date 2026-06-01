import { useTranslation } from "@runsheet/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { ArchiveIcon, MoreHorizontalIcon, RotateCcwIcon } from "lucide-react";
import type { ItemStatus } from "@/modules/items/components/types";

type ItemMoreActionsMenuProps = {
  itemName: string;
  status: ItemStatus;
  canArchive: boolean;
  canRestore: boolean;
  onArchive: () => void;
  onRestore: () => void;
};

/** Header overflow menu for an item editor. Archive (active) or Restore
 *  (archived); disabled by permissions. */
export const ItemMoreActionsMenu = ({
  itemName,
  status,
  canArchive,
  canRestore,
  onArchive,
  onRestore,
}: ItemMoreActionsMenuProps) => {
  const t = useTranslation();
  const isActive = status === "ACTIVE";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            data-component="ItemMoreActionsMenu"
            className="grid size-7 shrink-0 place-items-center rounded text-text-3 hover:bg-muted hover:text-foreground"
            aria-label={t("items.list.actionsAria", { name: itemName })}
          />
        }
      >
        <MoreHorizontalIcon className="size-3.5" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {isActive ? (
          <DropdownMenuItem
            variant="destructive"
            disabled={!canArchive}
            onClick={onArchive}
          >
            <ArchiveIcon aria-hidden="true" />
            {t("items.actions.archive")}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem disabled={!canRestore} onClick={onRestore}>
            <RotateCcwIcon aria-hidden="true" />
            {t("items.actions.restore")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
