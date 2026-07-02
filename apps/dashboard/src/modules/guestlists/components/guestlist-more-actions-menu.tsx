import { useTranslation } from "@runsheet/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { ArchiveIcon, RotateCcwIcon } from "lucide-react";
import { OverflowMenuTrigger } from "@/components/menus/overflow-menu-trigger";
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";

type GuestlistMoreActionsMenuProps = {
  guestlistName: string;
  status: GuestlistRecord["status"];
  canArchive: boolean;
  canRestore: boolean;
  onArchive: () => void;
  onRestore: () => void;
};

/** Header overflow menu for a guestlist editor. Archive (active) or Restore
 *  (archived); disabled by permissions. */
export const GuestlistMoreActionsMenu = ({
  guestlistName,
  status,
  canArchive,
  canRestore,
  onArchive,
  onRestore,
}: GuestlistMoreActionsMenuProps) => {
  const t = useTranslation();
  const isActive = status === "ACTIVE";
  return (
    <DropdownMenu>
      <OverflowMenuTrigger
        componentName="GuestlistMoreActionsMenu"
        ariaLabel={t("guestlists.list.actionsAria", { name: guestlistName })}
      />
      <DropdownMenuContent align="end" className="w-44">
        {isActive ? (
          <DropdownMenuItem
            variant="destructive"
            disabled={!canArchive}
            onClick={onArchive}
          >
            <ArchiveIcon aria-hidden="true" />
            {t("guestlists.actions.archiveGuestlist")}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem disabled={!canRestore} onClick={onRestore}>
            <RotateCcwIcon aria-hidden="true" />
            {t("guestlists.actions.restoreGuestlist")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
