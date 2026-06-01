import { useTranslation } from "@runsheet/i18n";
import { SidebarTrigger } from "@runsheet/ui/components/ui/sidebar";
import { ShellBreadcrumbs } from "@/components/shell/breadcrumbs";
import { useRouteShell } from "@/components/shell/route-shell/provider";
import type { RouteShellAction } from "@/components/shell/route-shell/types";

/** Topbar for workspace pages with mobile sidebar trigger and breadcrumbs. */
export const DashboardTopbar = () => {
  const t = useTranslation();
  const { routeShell, slots } = useRouteShell();

  return (
    <header className="sticky top-0 z-20 flex h-11 shrink-0 items-center gap-2 border-b border-border-1 bg-canvas px-3 md:pl-5 md:pr-5">
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger
          aria-label={t("shell.topbar.openSidebar")}
          className="md:hidden"
        />
        <ShellBreadcrumbs breadcrumbs={routeShell.breadcrumbs} />
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1">
        {slots.primary?.node ??
          routeShell.actions.map((action) => (
            <RouteShellActionButton key={action.type} action={action} />
          ))}
        {slots.secondary?.node}
      </div>
    </header>
  );
};

const RouteShellActionButton = ({
  action,
}: {
  action: RouteShellAction;
}): null => {
  switch (action.type) {
    case "createEvent":
    case "createOrder":
    case "createAttendee":
    case "editEvent":
      return null;
  }
};
