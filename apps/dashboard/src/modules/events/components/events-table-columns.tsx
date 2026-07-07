import { useTranslation } from "@runsheet/i18n";
import { ImagePlaceholder } from "@runsheet/ui/components/data-display/image-placeholder";
import { Badge } from "@runsheet/ui/components/ui/badge";
import type { DataTableColumnDef } from "@runsheet/ui/data-table";
import { cn } from "@runsheet/ui/lib/utils";
import { useMemo } from "react";
import type { EventsIndexEvent } from "@/modules/events/api/use-events-index-query";
import {
  deriveEventInitials,
  formatDateSummary,
  formatUpdatedAt,
  getEventDescription,
  getEventStatusDisplay,
} from "@/modules/events/lib/event-display";
import type { EventListSort } from "@/modules/events/lib/event-list-search";

/** Builds Events-specific column cells for the generic DataTable renderer. */
export const useEventsTableColumns = (): DataTableColumnDef<
  EventsIndexEvent,
  EventListSort
>[] => {
  const t = useTranslation();

  return useMemo(
    () => [
      {
        id: "event",
        header: t("events.index.table.event"),
        width: "minmax(16rem,1.5fr)",
        skeleton: "media",
        cell: ({ row: event }) => {
          const description =
            event.description || getEventDescription(event, t);

          return (
            <div className="flex min-w-0 items-center gap-3">
              <ImagePlaceholder
                seed={event.name}
                className="size-10 shrink-0 rounded-lg text-xs font-medium text-white"
                aria-label={t("events.index.table.eventImage", {
                  name: event.name,
                })}
              >
                {deriveEventInitials(event.name)}
              </ImagePlaceholder>
              <div className="min-w-0">
                <div className="truncate font-medium">{event.name}</div>
                <div className="truncate text-xs text-text-3">
                  {description}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        id: "date",
        header: t("events.index.table.date"),
        width: "minmax(12rem,1fr)",
        sortable: true,
        sortKey: "date",
        skeleton: "stacked",
        cell: ({ row: event }) => {
          const date = formatDateSummary(event.dates, event.timezone, t);
          return (
            <div className="min-w-0">
              <div className="truncate">{date.primary}</div>
              <div className="truncate text-xs text-text-3">
                {date.secondary}
              </div>
            </div>
          );
        },
      },
      {
        id: "location",
        header: t("events.index.table.location"),
        width: "minmax(11rem,1fr)",
        cellClassName: "text-text-2",
        cell: ({ row: event }) =>
          event.location || t("events.index.table.noLocation"),
      },
      {
        id: "status",
        header: t("events.index.table.status"),
        width: "minmax(8rem,.65fr)",
        skeleton: "badge",
        cellClassName: "truncate",
        cell: ({ row: event }) => {
          const status = getEventStatusDisplay(event);
          return (
            <Badge variant="secondary" className={status.className}>
              <span
                aria-hidden="true"
                className={cn("size-1.5 rounded-full", status.dotClassName)}
              />
              {t(status.labelKey)}
            </Badge>
          );
        },
      },
      {
        id: "attendees",
        header: t("events.index.table.attendees"),
        width: "minmax(7rem,.55fr)",
        skeleton: "number",
        align: "center",
        cellClassName: "text-text-2 tabular-nums",
        cell: ({ row: event }) => event.attendeeCount ?? "\u2014",
      },
      {
        id: "updated",
        header: t("events.index.table.updated"),
        width: "minmax(7rem,.55fr)",
        sortable: true,
        sortKey: "updated",
        cellClassName: "text-text-2",
        cell: ({ row: event }) => formatUpdatedAt(event.updatedAt, t),
      },
    ],
    [t],
  );
};
