import { useTranslation } from "@runsheet/i18n";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@runsheet/ui/components/ui/sidebar";
import { Link } from "@tanstack/react-router";
import { ChevronLeftIcon } from "lucide-react";
import type { EventSidebarData } from "@/components/shell/route-shell/types";
import type { ShellUser } from "@/components/shell/types";
import { UserMenu } from "@/components/shell/user-menu";
import { EventNav } from "@/modules/events/components/event-nav";
import { EventSwitcher } from "@/modules/events/components/event-switcher";
import { DEFAULT_EVENT_LIST_SEARCH } from "@/modules/events/lib/event-list-search";

type EventSidebarProps = {
  event: EventSidebarData;
  workspaceSlug: string;
  user: ShellUser;
};

/**
 * Event-scoped sidebar that replaces the workspace sidebar inside event routes:
 * event switcher header, a back-to-events link, grouped event navigation, and the
 * shared account footer. Renders the bare `Sidebar` primitive so it slots into the
 * single shell-level `SidebarProvider`.
 */
export const EventSidebar = ({
  event,
  workspaceSlug,
  user,
}: EventSidebarProps) => {
  const t = useTranslation();

  return (
    <Sidebar>
      <SidebarHeader>
        <EventSwitcher event={event} workspaceSlug={workspaceSlug} />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="sm"
              className="text-text-2 hover:text-foreground"
              render={
                <Link
                  to="/$workspaceSlug/events"
                  params={{ workspaceSlug }}
                  search={DEFAULT_EVENT_LIST_SEARCH}
                />
              }
            >
              <ChevronLeftIcon aria-hidden="true" />
              <span>{t("events.shell.nav.backToEvents")}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <EventNav
          eventId={event.id}
          workspaceSlug={workspaceSlug}
          eventSlug={event.slug}
          permissions={event.permissions}
        />
      </SidebarContent>
      <SidebarFooter className="border-sidebar-border border-t pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <UserMenu user={user} />
      </SidebarFooter>
    </Sidebar>
  );
};
