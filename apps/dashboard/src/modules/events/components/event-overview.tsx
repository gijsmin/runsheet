import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { cn } from "@runsheet/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import {
  CalendarIcon,
  FileTextIcon,
  MapPinIcon,
  QrCodeIcon,
  SettingsIcon,
  UsersIcon,
} from "lucide-react";
import { canManageEventSettings } from "@/lib/permissions";
import { DEFAULT_ATTENDEE_LIST_SEARCH } from "@/modules/attendees/lib/attendee-list-search";
import { ALL_GUESTLISTS_SLUG } from "@/modules/attendees/lib/attendee-routes";
import { DEFAULT_CHECK_IN_SEARCH } from "@/modules/check-in/lib/check-in-search";
import { useEventNavGuestlists } from "@/modules/events/api/use-event-nav-guestlists";
import { useActiveEvent } from "@/modules/events/context/event-context";
import {
  formatDateSummary,
  getEventStatusDisplay,
} from "@/modules/events/lib/event-display";

const cardClassName = "rounded-lg border border-border bg-background p-6";
const actionClassName =
  "flex items-center gap-3 rounded-lg border border-border bg-background px-4 py-3 font-medium text-foreground text-sm transition-colors hover:border-border-3 hover:bg-hover";

/**
 * Event landing tab. Summarises status, dates, and location, then attendee and
 * per-guestlist counts (reusing the sidebar's counts query), and offers quick
 * links into the main event surfaces. Counts degrade out when the viewer lacks
 * attendee/guestlist view; each action is gated by its own permission.
 */
export const EventOverview = () => {
  const t = useTranslation();
  const { event, workspaceSlug } = useActiveEvent();
  const permissions = event.permissions;
  const canViewAttendees = permissions.includes("attendee.view");
  const canViewCounts =
    canViewAttendees && permissions.includes("guestlist.view");

  const { guestlists } = useEventNavGuestlists(event.id, {
    paused: !canViewCounts,
  });
  const totalAttendees = guestlists.reduce(
    (sum, guestlist) => sum + guestlist.attendeeCount,
    0,
  );

  const status = getEventStatusDisplay(event);
  const dates = formatDateSummary(event.dates, event.timezone, t);
  const params = { workspaceSlug, eventSlug: event.slug };

  return (
    <div className="flex flex-col gap-5">
      <section className={cardClassName}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-foreground text-lg">
                {event.name}
              </h2>
              <Badge variant="secondary" className={status.className}>
                <span
                  aria-hidden="true"
                  className={cn("size-1.5 rounded-full", status.dotClassName)}
                />
                {t(status.labelKey)}
              </Badge>
            </div>
            <dl className="flex flex-col gap-1.5 text-sm">
              <div className="flex items-center gap-2 text-text-2">
                <CalendarIcon
                  className="size-4 shrink-0 text-text-4"
                  aria-hidden="true"
                />
                <span>{dates.primary}</span>
                <span className="text-text-3">{dates.secondary}</span>
              </div>
              <div className="flex items-center gap-2 text-text-2">
                <MapPinIcon
                  className="size-4 shrink-0 text-text-4"
                  aria-hidden="true"
                />
                <span>
                  {event.location || t("events.index.table.noLocation")}
                </span>
              </div>
            </dl>
          </div>
          {canViewCounts ? (
            <div className="text-right">
              <div className="font-semibold text-3xl text-foreground tabular-nums">
                {totalAttendees}
              </div>
              <div className="text-text-3 text-xs">
                {t("events.shell.overview.stats.totalAttendees")}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {canViewCounts && guestlists.length > 0 ? (
        <section className={cardClassName}>
          <h3 className="font-semibold text-foreground text-sm">
            {t("events.shell.overview.guestlists.title")}
          </h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {guestlists.map((guestlist) => (
              <li key={guestlist.id}>
                <Link
                  to="/$workspaceSlug/events/$eventSlug/attendees/$guestlistSlug"
                  params={{ ...params, guestlistSlug: guestlist.slug }}
                  search={DEFAULT_ATTENDEE_LIST_SEARCH}
                  className="flex items-center justify-between rounded-md border border-border-2 px-3 py-2 text-sm transition-colors hover:border-border-3 hover:bg-hover"
                >
                  <span className="min-w-0 truncate text-text-1">
                    {guestlist.name}
                  </span>
                  <span className="text-text-3 tabular-nums">
                    {guestlist.attendeeCount}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h3 className="mb-3 font-semibold text-foreground text-sm">
          {t("events.shell.overview.actions.title")}
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {canViewAttendees ? (
            <Link
              to="/$workspaceSlug/events/$eventSlug/attendees/$guestlistSlug"
              params={{ ...params, guestlistSlug: ALL_GUESTLISTS_SLUG }}
              search={DEFAULT_ATTENDEE_LIST_SEARCH}
              className={actionClassName}
            >
              <UsersIcon className="size-4 text-text-3" aria-hidden="true" />
              {t("events.shell.overview.actions.attendees")}
            </Link>
          ) : null}
          <Link
            to="/$workspaceSlug/events/$eventSlug/templates"
            params={params}
            className={actionClassName}
          >
            <FileTextIcon className="size-4 text-text-3" aria-hidden="true" />
            {t("events.shell.overview.actions.templates")}
          </Link>
          {permissions.includes("checkin.view") ? (
            <Link
              to="/$workspaceSlug/events/$eventSlug/check-in/{-$attendeeId}"
              params={params}
              search={DEFAULT_CHECK_IN_SEARCH}
              className={actionClassName}
            >
              <QrCodeIcon className="size-4 text-text-3" aria-hidden="true" />
              {t("events.shell.overview.actions.checkIn")}
            </Link>
          ) : null}
          {canManageEventSettings(permissions) ? (
            <Link
              to="/$workspaceSlug/events/$eventSlug/settings"
              params={params}
              className={actionClassName}
            >
              <SettingsIcon className="size-4 text-text-3" aria-hidden="true" />
              {t("events.shell.overview.actions.settings")}
            </Link>
          ) : null}
        </div>
      </section>
    </div>
  );
};
