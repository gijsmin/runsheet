import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { cn } from "@runsheet/ui/lib/utils";
import { DownloadIcon, InfoIcon, MoreHorizontalIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Trailing actions for an assigned-item row: a direct download (icon or wide
 * "Download all"), an info button that opens the inspect dialog/sheet, and a
 * more menu for secondary actions. Download is only rendered when the caller
 * passes `onDownload` (capability-gated upstream); the more menu only when
 * `moreMenu` content is supplied.
 */
export const AssignedItemActions = ({
  itemName,
  onInspect,
  onDownload,
  downloadVariant = "icon",
  moreMenu,
}: {
  itemName: string;
  onInspect?: (() => void) | undefined;
  onDownload?: (() => void) | undefined;
  downloadVariant?: "icon" | "wide" | undefined;
  moreMenu?: ReactNode | undefined;
}) => {
  const t = useTranslation();
  return (
    <div className="flex items-center gap-1">
      {onDownload ? (
        downloadVariant === "wide" ? (
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={onDownload}
            className="h-[26px] gap-1.5 text-text-2"
          >
            <DownloadIcon className="size-3" aria-hidden />
            {t("attendees.items.downloadAll")}
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            onClick={onDownload}
            aria-label={t("attendees.items.downloadAria", { name: itemName })}
            className="size-[26px] text-text-2"
          >
            <DownloadIcon className="size-3" aria-hidden />
          </Button>
        )
      ) : null}

      {onInspect ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onInspect}
          aria-label={t("attendees.items.inspectAria", { name: itemName })}
          className="size-6 text-text-3 hover:text-foreground"
        >
          <InfoIcon className="size-[15px]" aria-hidden />
        </Button>
      ) : null}

      {moreMenu ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={t("attendees.items.moreAria", { name: itemName })}
                className={cn("size-6 text-text-3 hover:text-foreground")}
              />
            }
          >
            <MoreHorizontalIcon className="size-4" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">{moreMenu}</DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
};
