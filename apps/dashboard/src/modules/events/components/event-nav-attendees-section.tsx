import { useTranslation } from "@runsheet/i18n";
import {
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@runsheet/ui/components/ui/sidebar";
import { cn } from "@runsheet/ui/lib/utils";
import { Link, useMatchRoute } from "@tanstack/react-router";
import { ChevronDownIcon } from "lucide-react";
import { useMemo } from "react";
import { DEFAULT_ATTENDEE_LIST_SEARCH } from "@/modules/attendees/lib/attendee-list-search";
import { ALL_GUESTLISTS_SLUG } from "@/modules/attendees/lib/parse-attendee-route";
import type { EventNavGuestlist } from "@/modules/events/api/use-event-nav-guestlists";
import type { EventNavLinkParams } from "@/modules/events/components/event-nav-item";

/** The optional-segment attendees route; all drawer segments default to undefined. */
const ATTENDEES_TO =
  "/$workspaceSlug/events/$eventSlug/attendees/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}" as const;

type EventNavAttendeesSectionProps = {
  params: EventNavLinkParams;
  guestlists: readonly EventNavGuestlist[];
};

/**
 * Attendees sidebar section (spec 0029 design): the parent row links to the full
 * attendee list (`/attendees/all`) and shows the total count; each active
 * guestlist is a child row linking to the list scoped to that guestlist
 * (`/attendees/{slug}`) with its own count. The active row is driven by the
 * `{guestlistSlug}` path segment — the parent is active on the `all` scope, a
 * child when the current slug matches. Guestlists come from the caller (paused
 * unless the viewer has attendee.view + guestlist.view), so an empty list cleanly
 * degrades to a flat "Attendees" link.
 */
export const EventNavAttendeesSection = ({
  params,
  guestlists,
}: EventNavAttendeesSectionProps) => {
  const t = useTranslation();
  const matchRoute = useMatchRoute();
  const attendeesMatch = matchRoute({ to: ATTENDEES_TO, params, fuzzy: true });
  const onAttendees = Boolean(attendeesMatch);
  // A missing first segment normalizes to the `all` scope (matches the route).
  const activeSlug = attendeesMatch
    ? (attendeesMatch.drawerSegment ?? ALL_GUESTLISTS_SLUG)
    : undefined;
  const parentActive = onAttendees && activeSlug === ALL_GUESTLISTS_SLUG;

  const sorted = useMemo(
    () => [...guestlists].sort((a, b) => a.sortOrder - b.sortOrder),
    [guestlists],
  );
  const total = useMemo(
    () => sorted.reduce((sum, guestlist) => sum + guestlist.attendeeCount, 0),
    [sorted],
  );
  const label = t("events.shell.nav.attendees");

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        size="compact"
        isActive={parentActive}
        className="font-normal data-active:font-medium"
        render={
          <Link
            to={ATTENDEES_TO}
            params={{
              ...params,
              drawerSegment: ALL_GUESTLISTS_SLUG,
              drawerDetailSegment: undefined,
              drawerTabSegment: undefined,
            }}
            search={DEFAULT_ATTENDEE_LIST_SEARCH}
            aria-current={parentActive ? "page" : undefined}
          />
        }
      >
        <span
          aria-hidden="true"
          className={cn(
            "size-3.5 shrink-0 rounded-full border-2",
            onAttendees ? "border-status-green-fg" : "border-text-4",
          )}
        />
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {sorted.length > 0 ? (
          <>
            <span className="ml-auto min-w-7 shrink-0 text-right text-text-3 text-xs tabular-nums">
              {total}
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              className="size-3 shrink-0 text-text-4"
            />
          </>
        ) : null}
      </SidebarMenuButton>
      {sorted.length > 0 ? (
        <SidebarMenuSub>
          {sorted.map((guestlist) => {
            const active = activeSlug === guestlist.slug;
            return (
              <SidebarMenuSubItem key={guestlist.id}>
                <SidebarMenuSubButton
                  size="sm"
                  isActive={active}
                  className="font-normal data-active:font-medium"
                  render={
                    <Link
                      to={ATTENDEES_TO}
                      params={{
                        ...params,
                        drawerSegment: guestlist.slug,
                        drawerDetailSegment: undefined,
                        drawerTabSegment: undefined,
                      }}
                      search={DEFAULT_ATTENDEE_LIST_SEARCH}
                      aria-current={active ? "page" : undefined}
                    />
                  }
                >
                  <span className="truncate">{guestlist.name}</span>
                  <span className="ml-auto min-w-7 shrink-0 text-right text-text-3 text-xs tabular-nums">
                    {guestlist.attendeeCount}
                  </span>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            );
          })}
        </SidebarMenuSub>
      ) : null}
    </SidebarMenuItem>
  );
};
