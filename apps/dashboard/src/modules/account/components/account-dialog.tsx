import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { getRouteApi, useRouter } from "@tanstack/react-router";
import { XIcon } from "lucide-react";
import { useViewer } from "@/modules/account/api/use-viewer";
import { AccountDialogIdentity } from "@/modules/account/components/account-dialog-identity";
import { AccountTabNav } from "@/modules/account/components/account-tab-nav";
import { AccountTabPanel } from "@/modules/account/components/account-tab-panel";
import {
  closeAccountDialog,
  setAccountTab,
} from "@/modules/account/lib/account-dialog-router";
import {
  type AccountTab,
  resolveAccountTab,
} from "@/modules/account/lib/account-dialog-search";

/**
 * Global account dialog. Mounted at the authenticated layout
 * (`_app/route.tsx`) so every authenticated page inherits it. Open
 * state lives in the URL search param `account=<tab>`; closing
 * strips only that key while preserving pathname + other search
 * params.
 */
export const AccountDialog = () => {
  const t = useTranslation();
  const router = useRouter();
  const { viewer } = useViewer();
  const { account } = appRoute.useSearch();
  const open = account !== undefined;
  const active: AccountTab = resolveAccountTab(account) ?? "profile";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) void closeAccountDialog(router);
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="grid h-[min(600px,calc(100vh-2rem))] max-h-[90vh] w-[min(800px,calc(100vw-2rem))] max-w-none grid-cols-1 gap-0 overflow-hidden rounded-xl p-0 sm:max-w-none md:grid-cols-[216px_1fr]"
      >
        {/* Desktop left rail: identity + vertical tab nav. Hidden on mobile. */}
        <aside
          aria-label={t("account.shellTitle")}
          className="hidden min-h-0 flex-col gap-2 border-r border-sidebar-border bg-sidebar p-2 text-sidebar-foreground md:flex"
        >
          {viewer ? <AccountDialogIdentity viewer={viewer} /> : null}
          <AccountTabNav
            active={active}
            onChange={(tab) => void setAccountTab(router, tab)}
            layout="vertical"
          />
        </aside>

        {/* Right pane: top bar + (mobile pill bar) + scrolling body. */}
        <div className="flex min-h-0 flex-col bg-popover">
          <div className="flex items-center gap-2 border-b border-border-1 px-5 py-3">
            <DialogTitle className="text-sm font-semibold text-text-2">
              {t("account.shellTitle")}
            </DialogTitle>
            <div className="flex-1" />
            <DialogClose
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("account.close")}
                />
              }
            >
              <XIcon className="size-4" aria-hidden="true" />
            </DialogClose>
          </div>

          {/* Mobile-only pill row across the top of the panel. */}
          <div className="flex overflow-x-auto border-b border-border-1 px-3 py-2 md:hidden">
            <AccountTabNav
              active={active}
              onChange={(tab) => void setAccountTab(router, tab)}
              layout="horizontal"
            />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <AccountTabPanel active={active} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const appRoute = getRouteApi("/_app");
