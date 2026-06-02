import { useTranslation } from "@runsheet/i18n";
import {
  StatusBadge,
  type StatusBadgeTone,
} from "@runsheet/ui/components/data-display/status-badge";
import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { DrawerSection } from "@/components/drawer/drawer-section";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import { ATTENDEES_DRAWER_TO } from "@/modules/attendees/components/attendee-detail-tabs";
import { formatAssignedItemDate } from "@/modules/attendees/lib/assigned-item-display";
import { parseAttendeeListSearch } from "@/modules/attendees/lib/attendee-list-search";
import { groupAssignedItemSummary } from "@/modules/attendees/lib/attendee-overview-model";

const SUMMARY_STATUS_TONE: Record<string, StatusBadgeTone> = {
  PENDING: "warning",
  APPROVED: "success",
  DECLINED: "danger",
};

const SUMMARY_STATUS_LABEL = {
  PENDING: "attendees.items.statusPending",
  APPROVED: "attendees.items.statusApproved",
  DECLINED: "attendees.items.statusDeclined",
} as const;

export const AttendeeAssignedItemsSummary = ({
  workspaceSlug,
  eventSlug,
  attendee,
  timezone,
}: {
  workspaceSlug: string;
  eventSlug: string;
  attendee: AttendeeDetailRecord;
  timezone: string;
}) => {
  const t = useTranslation();
  const { visibleGroups, hiddenCount } = useMemo(
    () => groupAssignedItemSummary(attendee.assignedItems),
    [attendee.assignedItems],
  );

  return (
    <DrawerSection
      title={t("attendees.items.sectionTitle")}
      action={
        <Link
          to={ATTENDEES_DRAWER_TO}
          params={{
            workspaceSlug,
            eventSlug,
            drawerSegment: attendee.guestlist.slug,
            drawerDetailSegment: attendee.displayId,
            drawerTabSegment: "items",
          }}
          search={(current) => parseAttendeeListSearch(current)}
          className="rounded-md px-2 py-1 font-medium text-brand-soft-fg text-xs outline-none transition-colors hover:text-brand focus-visible:ring-2 focus-visible:ring-brand-soft"
        >
          {t("attendees.items.viewAssignedItems")}
        </Link>
      }
    >
      {visibleGroups.length > 0 ? (
        <>
          <div className="overflow-hidden rounded-[10px] border border-border-2">
            {visibleGroups.map((group) => {
              const { assignedItem } = group;
              const dateLabel = formatAssignedItemDate(
                assignedItem.eventDate,
                timezone,
              );
              const itemLabel =
                group.quantity > 1
                  ? t("attendees.items.quantityName", {
                      quantity: group.quantity,
                      name: assignedItem.item.name,
                    })
                  : assignedItem.item.name;
              return (
                <div
                  key={group.key}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 border-border-1 border-b px-3.5 py-2.5 last:border-b-0"
                >
                  <div className="min-w-0">
                    <span className="block truncate font-medium text-foreground text-sm">
                      {itemLabel}
                    </span>
                    {dateLabel ? (
                      <span className="block truncate text-text-3 text-xs leading-tight">
                        {dateLabel}
                      </span>
                    ) : null}
                  </div>
                  <StatusBadge
                    tone={SUMMARY_STATUS_TONE[assignedItem.status]}
                    label={t(SUMMARY_STATUS_LABEL[assignedItem.status])}
                  />
                </div>
              );
            })}
          </div>
          {hiddenCount > 0 ? (
            <p className="mt-2 text-text-3 text-xs">
              {t("attendees.items.moreAssignedItems", { count: hiddenCount })}
            </p>
          ) : null}
        </>
      ) : (
        <p className="text-text-3 text-xs">
          {t("attendees.items.emptyDescription")}
        </p>
      )}
    </DrawerSection>
  );
};
