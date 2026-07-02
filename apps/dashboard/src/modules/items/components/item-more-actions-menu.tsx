import { useTranslation } from "@runsheet/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { ArchiveIcon, RotateCcwIcon } from "lucide-react";
import { OverflowMenuTrigger } from "@/components/menus/overflow-menu-trigger";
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
      <OverflowMenuTrigger
        componentName="ItemMoreActionsMenu"
        ariaLabel={t("items.list.actionsAria", { name: itemName })}
      />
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
