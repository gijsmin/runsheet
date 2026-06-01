import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import type { ReactNode } from "react";

type SettingsWorkspaceTopbarProps = {
  /** Already-translated page title — the second `Settings › <title>` crumb. */
  title: string;
  action?: ReactNode;
};

/** Main-pane topbar for an event-settings Workspace surface: the mobile sidebar
 *  trigger plus a `Settings › <title>` breadcrumb. `title` and `action` stay
 *  caller-owned so copy and the create/usage controls remain explicit; only the
 *  invariant Settings + sidebar labels are owned here. Reused by Items,
 *  Guestlists, and future event-settings master-detail pages. */
export const SettingsWorkspaceTopbar = ({
  title,
  action,
}: SettingsWorkspaceTopbarProps) => {
  const t = useTranslation();
  return (
    <WorkspacePaneTopbar
      showSidebarTrigger
      sidebarTriggerLabel={t("shell.topbar.openSidebar")}
      breadcrumbs={[
        { label: t("events.shell.nav.settings") },
        { label: title },
      ]}
      action={action}
    />
  );
};
