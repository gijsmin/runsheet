import { useTranslation } from "@runsheet/i18n";
import { WorkspaceCloseButton } from "@runsheet/ui/components/layout/workspace-topbar";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { ChevronLeftIcon } from "lucide-react";
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";
import { GuestlistMoreActionsMenu } from "@/modules/guestlists/components/guestlist-more-actions-menu";
import { GuestlistStatusBadge } from "@/modules/guestlists/components/guestlist-status-badge";

/** Top section of the guestlist detail pane: mobile back link, name + prefix
 *  badge + status, the overflow (archive/restore) menu, and the desktop close
 *  button. */
export const GuestlistDetailHeader = ({
  name,
  codePrefix,
  guestlist,
  activeFieldCount,
  canArchive,
  canRestore,
  onArchive,
  onRestore,
  onCloseEditor,
}: {
  name: string;
  codePrefix: string;
  guestlist: GuestlistRecord | null;
  activeFieldCount: number;
  canArchive: boolean;
  canRestore: boolean;
  onArchive: () => void;
  onRestore: () => void;
  onCloseEditor: () => void;
}) => {
  const t = useTranslation();
  return (
    <div data-component="GuestlistDetailHeader" className="shrink-0">
      <div className="flex h-11 items-center border-border-1 border-b bg-canvas px-3 lg:hidden">
        <button
          type="button"
          onClick={onCloseEditor}
          className="flex items-center gap-1 rounded-md px-2 py-1.5 font-medium text-sm text-text-2 transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <ChevronLeftIcon className="-ml-1 size-4" aria-hidden="true" />
          {t("guestlists.actions.backToGuestlists")}
        </button>
      </div>
      <div className="flex min-h-[4.5rem] items-center gap-3 border-border-1 border-b px-5 py-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate font-semibold text-foreground text-sm">
              {name || t("guestlists.detail.titleFallback")}
            </h2>
            {guestlist ? (
              <GuestlistStatusBadge status={guestlist.status} />
            ) : null}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-text-3 text-xs">
            <span>{t("guestlists.detail.prefixLabel")}</span>
            <Badge
              variant="outline"
              className="rounded-md font-mono tracking-wide"
            >
              {codePrefix || t("guestlists.detail.prefixFallback")}
            </Badge>
            {guestlist ? (
              <span>
                {"·"}
                {""}
                {t("guestlists.detail.customFieldsCount", {
                  count: activeFieldCount,
                })}
              </span>
            ) : null}
          </div>
        </div>

        {guestlist ? (
          <GuestlistMoreActionsMenu
            guestlistName={name || t("guestlists.detail.titleFallback")}
            status={guestlist.status}
            canArchive={canArchive}
            canRestore={canRestore}
            onArchive={onArchive}
            onRestore={onRestore}
          />
        ) : null}

        <WorkspaceCloseButton
          onClick={onCloseEditor}
          label={t("guestlists.actions.backToGuestlists")}
          className="hidden lg:inline-flex"
        />
      </div>
    </div>
  );
};
