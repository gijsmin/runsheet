import { useTranslation } from "@runsheet/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { ArchiveIcon, MoreHorizontalIcon, RotateCcwIcon } from "lucide-react";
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
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            data-component="GuestlistMoreActionsMenu"
            className="grid size-7 shrink-0 place-items-center rounded text-text-3 hover:bg-muted hover:text-foreground"
            aria-label={t("guestlists.list.actionsAria", {
              name: guestlistName,
            })}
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
