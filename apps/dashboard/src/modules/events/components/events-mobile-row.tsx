import { useTranslation } from "@runsheet/i18n";
import { ImagePlaceholder } from "@runsheet/ui/components/data-display/image-placeholder";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { cn } from "@runsheet/ui/lib/utils";
import { MoreHorizontalIcon } from "lucide-react";
import type { EventsIndexEvent } from "@/modules/events/api/use-events-index-query";
import {
  deriveEventInitials,
  formatEventDate,
  formatEventTime,
  getEventStatusDisplay,
  sameCalendarDay,
} from "@/modules/events/lib/event-display";

type EventsMobileRowProps = {
  event: EventsIndexEvent;
};

/** Mobile list row for Events inside the generic DataTable mobile slot. */
export const EventsMobileRow = ({ event }: EventsMobileRowProps) => {
  const t = useTranslation();
  const status = getEventStatusDisplay(event);
  const schedule = formatMobileSchedule(event, t);
  const location = event.location || t("events.index.table.noLocation");

  return (
    <div className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-3 gap-y-1.5">
      <ImagePlaceholder
        seed={event.name}
        className="row-span-3 size-11 rounded-xl text-xs font-semibold text-white"
        aria-label={t("events.index.table.eventImage", {
          name: event.name,
        })}
      >
        {deriveEventInitials(event.name)}
      </ImagePlaceholder>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-2.5">
        <h2 className="min-w-0 truncate text-sm font-semibold leading-5 text-foreground">
          {event.name}
        </h2>
        <Badge
          variant="secondary"
          className={cn("h-5 shrink-0 px-2 text-xs", status.className)}
        >
          <span
            aria-hidden="true"
            className={cn("size-1.5 rounded-full", status.dotClassName)}
          />
          {t(status.labelKey)}
        </Badge>
      </div>

      <div className="min-w-0 text-xs leading-5 text-text-3">
        <span>{schedule}</span>
        {location ? (
          <>
            <span aria-hidden="true">{" \u00b7 "}</span>
            <span>{location}</span>
          </>
        ) : null}
      </div>

      <div className="flex min-w-0 items-end justify-between gap-3 text-xs leading-5 text-text-3">
        <div className="min-w-0">
          <span>{t("events.index.table.attendees")}</span>
          <span aria-hidden="true"> </span>
          <span className="font-semibold text-foreground">{"\u2014"}</span>
        </div>
        <span className="shrink-0 text-text-3" aria-hidden="true">
          <MoreHorizontalIcon className="size-4" />
        </span>
      </div>
    </div>
  );
};

const formatMobileSchedule = (
  event: EventsIndexEvent,
  t: ReturnType<typeof useTranslation>,
): string => {
  const first = event.dates[0];
  if (!first) return t("events.index.table.noDates");

  const last = event.dates[event.dates.length - 1] ?? first;
  const startsAt = new Date(first.startsAt);
  const endsAt = new Date(last.endsAt);
  const start = `${formatEventDate(
    startsAt,
    event.timezone,
  )} \u00b7 ${formatEventTime(startsAt, event.timezone)}`;
  const endTime = formatEventTime(endsAt, event.timezone);

  if (sameCalendarDay(startsAt, endsAt, event.timezone)) {
    return `${start}\u2013${endTime}`;
  }

  return `${start} \u2192 ${formatEventDate(
    endsAt,
    event.timezone,
  )} \u00b7 ${endTime}`;
};
