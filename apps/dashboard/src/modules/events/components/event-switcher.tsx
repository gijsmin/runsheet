import { useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@runsheet/ui/components/ui/sidebar";
import { Link } from "@tanstack/react-router";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import type { EventSidebarData } from "@/components/shell/route-shell/types";
import { DEFAULT_EVENT_LIST_SEARCH } from "@/modules/events/lib/event-list-search";

type EventSwitcherProps = {
  event: EventSidebarData;
  workspaceSlug: string;
};

/**
 * Sidebar header control for the active event. Mirrors the workspace switcher
 * affordance (avatar + name + chevron) and offers a link back to the workspace
 * events index; a full event list is owned by later specs.
 */
export const EventSwitcher = ({ event, workspaceSlug }: EventSwitcherProps) => {
  const t = useTranslation();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                aria-label={t("events.shell.switcher.label")}
                className="data-[popup-open]:bg-sidebar-accent data-[popup-open]:text-sidebar-accent-foreground"
              />
            }
          >
            <SeededAvatar
              name={event.name}
              seed={event.id}
              imageUrl={event.image?.url}
              size="sm"
              className="rounded-md"
            />
            <span className="min-w-0 flex-1 truncate font-medium">
              {event.name}
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              className="ml-auto text-text-3"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="bottom" align="start" className="min-w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                {t("events.shell.switcher.label")}
              </DropdownMenuLabel>
              <DropdownMenuItem className="min-w-0">
                <SeededAvatar
                  name={event.name}
                  seed={event.id}
                  imageUrl={event.image?.url}
                  size="sm"
                  className="rounded-md"
                />
                <span className="min-w-0 flex-1 truncate">{event.name}</span>
                <CheckIcon aria-hidden="true" />
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                className="min-w-0"
                render={
                  <Link
                    to="/$workspaceSlug/events"
                    params={{ workspaceSlug }}
                    search={DEFAULT_EVENT_LIST_SEARCH}
                  />
                }
              >
                {t("events.shell.switcher.viewAll")}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
};
