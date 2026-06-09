import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { MoreHorizontalIcon } from "lucide-react";

/**
 * Collapsed-row "⋯" menu: secondary actions only (View details, View activity,
 * Remove unissued). No "Edit allocations" — editing is the expanded row itself;
 * lifecycle approve/decline live on the attendee decision bar.
 */
export const AssignedItemGroupActionsMenu = ({
  itemName,
  onViewDetails,
  onViewActivity,
  onRemoveUnissued,
}: {
  itemName: string;
  onViewDetails: () => void;
  onViewActivity?: (() => void) | undefined;
  /** Provided only when removable (unissued) copies exist and the viewer can manage. */
  onRemoveUnissued?: (() => void) | undefined;
}) => {
  const t = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={t("attendees.items.moreAria", { name: itemName })}
            className="size-7 text-text-3 hover:text-foreground"
          />
        }
      >
        <MoreHorizontalIcon className="size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={onViewDetails}>
          {t("attendees.items.viewHistory")}
        </DropdownMenuItem>
        {onViewActivity ? (
          // TODO: opens the attendee Activity tab UNFILTERED. Scope it to this
          // item once the backend supports item-level activity filtering.
          <DropdownMenuItem onClick={onViewActivity}>
            {t("attendees.items.viewActivity")}
          </DropdownMenuItem>
        ) : null}
        {onRemoveUnissued ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onRemoveUnissued}>
              {t("attendees.items.removeUnissued")}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
