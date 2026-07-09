import { useTranslation } from "@runsheet/i18n";
import {
  WorkspaceMain,
  WorkspacePaneBody,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";

/**
 * Access-limited surface shown when the viewer lacks `order.view` (spec 0032
 * §UI Notes): a labeled message instead of an empty list, while the container
 * pauses queries. Backend authorization remains the source of truth; this is
 * convenience only.
 */
export const OrdersAccessLimited = () => {
  const t = useTranslation();
  return (
    <WorkspaceRoot>
      <WorkspaceMain pane="main" className="flex-1">
        <WorkspacePaneTopbar
          showSidebarTrigger
          sidebarTriggerLabel={t("shell.topbar.openSidebar")}
          breadcrumbs={[{ label: t("orders.list.title") }]}
        />
        <WorkspacePaneBody className="grid place-items-center p-8">
          <div className="max-w-md text-center">
            <h1 className="font-semibold text-foreground text-xl">
              {t("orders.accessLimited.title")}
            </h1>
            <p className="mt-2 text-sm text-text-2">
              {t("orders.accessLimited.description")}
            </p>
          </div>
        </WorkspacePaneBody>
      </WorkspaceMain>
    </WorkspaceRoot>
  );
};
