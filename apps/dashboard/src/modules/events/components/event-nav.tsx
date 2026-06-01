import { useTranslation } from "@runsheet/i18n";
import { useMatchRoute } from "@tanstack/react-router";
import {
  ActivityIcon,
  BarChart3Icon,
  ClipboardListIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  QrCodeIcon,
  SettingsIcon,
  TicketIcon,
  UsersIcon,
} from "lucide-react";
import { canViewAttendees, canViewGuestlists } from "@/lib/permissions";
import { useEventNavGuestlists } from "@/modules/events/api/use-event-nav-guestlists";
import { EventNavAttendeesSection } from "@/modules/events/components/event-nav-attendees-section";
import { EventNavGroup } from "@/modules/events/components/event-nav-group";
import {
  EventNavItem,
  type EventNavLinkParams,
} from "@/modules/events/components/event-nav-item";
import { EventNavNestedItem } from "@/modules/events/components/event-nav-nested-item";
import { resolveNestedNavParentActive } from "@/modules/events/lib/event-nav-active";
import {
  buildEventNavGroups,
  type EventNavTo,
} from "@/modules/events/lib/event-nav-items";

/** Leading icons for top-level event nav rows, keyed by nav entry key. */
const NAV_ICONS: Record<string, LucideIcon> = {
  overview: LayoutDashboardIcon,
  attendees: UsersIcon,
  items: TicketIcon,
  briefings: ClipboardListIcon,
  templates: FileTextIcon,
  "check-in": QrCodeIcon,
  activity: ActivityIcon,
  reports: BarChart3Icon,
  settings: SettingsIcon,
};

type EventNavProps = {
  eventId: string;
  workspaceSlug: string;
  eventSlug: string;
  permissions: readonly string[];
};

/** Grouped, permission-gated event sidebar navigation. */
export const EventNav = ({
  eventId,
  workspaceSlug,
  eventSlug,
  permissions,
}: EventNavProps) => {
  const t = useTranslation();
  const matchRoute = useMatchRoute();
  const params: EventNavLinkParams = { workspaceSlug, eventSlug };
  const groups = buildEventNavGroups(permissions);
  // Guestlist sub-nav under Attendees needs attendee counts (attendee.view) and
  // the guestlists themselves (guestlist.view); pause otherwise.
  const { guestlists } = useEventNavGuestlists(eventId, {
    paused: !(canViewAttendees(permissions) && canViewGuestlists(permissions)),
  });

  const isActive = (to: EventNavTo, fuzzy: boolean): boolean =>
    Boolean(matchRoute({ to, params, fuzzy }));

  return (
    <nav aria-label={t("events.shell.nav.label")}>
      {groups.map((group) => (
        <EventNavGroup key={group.key} labelKey={group.labelKey}>
          {group.entries.map((entry) => {
            if (entry.key === "attendees") {
              return (
                <EventNavAttendeesSection
                  key={entry.key}
                  params={params}
                  guestlists={guestlists}
                />
              );
            }
            if (entry.kind === "nested") {
              const items = entry.children.map((child) => ({
                ...child,
                active: isActive(child.to, false),
              }));

              return (
                <EventNavNestedItem
                  key={entry.key}
                  labelKey={entry.labelKey}
                  to={entry.to}
                  params={params}
                  icon={NAV_ICONS[entry.key] ?? UsersIcon}
                  active={resolveNestedNavParentActive({
                    parentMatches: isActive(entry.to, true),
                    hasActiveChild: items.some((child) => child.active),
                  })}
                  items={items}
                />
              );
            }
            return (
              <EventNavItem
                key={entry.key}
                labelKey={entry.labelKey}
                to={entry.to}
                params={params}
                icon={NAV_ICONS[entry.key] ?? LayoutDashboardIcon}
                active={isActive(entry.to, entry.key !== "overview")}
              />
            );
          })}
        </EventNavGroup>
      ))}
    </nav>
  );
};
