import type { useTranslation } from "@runsheet/i18n";
import { formatEventDate } from "@/modules/events/lib/event-display";
import type {
  AssignableItemOption,
  AssignedItemGroupRow,
  AssignedItemStatus,
  AssignedItemsCapabilities,
  EventDateOption,
  GroupableAssignedItem,
} from "@/modules/attendees/lib/assigned-items-types";

type Translate = ReturnType<typeof useTranslation>;

/** Source assigned-item shape from the attendee detail query (foundation fields). */
export type SourceAssignedItem = {
  id: string;
  status: AssignedItemStatus;
  createdAt: string;
  updatedAt?: string | null;
  item: {
    id: string;
    name: string;
    description?: string | null;
    category: string;
    color?: string | null;
    icon?: string | null;
  };
  eventDate: {
    id: string;
    name?: string | null;
    startsAt: string;
    endsAt?: string | null;
  } | null;
};

/** Title-cases a GraphQL `ItemCategory` enum value, e.g. ACCESS → "Access". */
export const humanizeItemCategory = (category: string): string => {
  if (!category) return "";
  const lower = category.toLowerCase().replace(/_/g, " ");
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};

/**
 * Adapts the GraphQL assigned-item rows into the pure grouping view-model.
 * The live query carries only foundation fields, so issue/downloadable stay
 * unset; the category enum is humanized for the sub-line.
 */
export const toGroupableAssignedItems = (
  items: readonly SourceAssignedItem[],
): GroupableAssignedItem[] =>
  items.map((item) => ({
    id: item.id,
    status: item.status,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt ?? null,
    deletedAt: null,
    issue: null,
    downloadable: null,
    item: {
      id: item.item.id,
      name: item.item.name,
      description: item.item.description ?? null,
      category: humanizeItemCategory(item.item.category),
      color: item.item.color ?? null,
      icon: item.item.icon ?? null,
    },
    eventDate: item.eventDate
      ? {
          id: item.eventDate.id,
          name: item.eventDate.name ?? null,
          startsAt: item.eventDate.startsAt,
          endsAt: item.eventDate.endsAt ?? null,
        }
      : null,
  }));

type SourceEventDate = {
  id: string;
  name?: string | null;
  startsAt: string;
};

/** Event date → date selector option (named, else formatted in the event tz). */
export const toEventDateOption = (
  date: SourceEventDate,
  timezone: string,
): EventDateOption => ({
  id: date.id,
  label:
    date.name?.trim() || formatEventDate(new Date(date.startsAt), timezone),
});

export const toEventDateOptions = (
  dates: readonly SourceEventDate[],
  timezone: string,
): EventDateOption[] => dates.map((date) => toEventDateOption(date, timezone));

type SourceItemOption = {
  id: string;
  name: string;
  category: string;
  color?: string | null;
  icon?: string | null;
  appliesToMode: string;
  dates: readonly SourceEventDate[];
};

/**
 * Event item → assign picker option. Date-specific items expose their valid
 * dates (the adaptive date control reads only these); non-date-specific items
 * carry no dates.
 */
export const toAssignableItemOption = (
  item: SourceItemOption,
  timezone: string,
): AssignableItemOption => {
  const supportsDates = item.appliesToMode === "SPECIFIC_DATES";
  return {
    id: item.id,
    name: item.name,
    category: humanizeItemCategory(item.category),
    icon: item.icon ?? null,
    color: item.color ?? null,
    supportsDates,
    dates: supportsDates ? toEventDateOptions(item.dates, timezone) : [],
  };
};

/** Date label for a row: the event-date name, else the formatted date, else null. */
export const formatRowDateLabel = (
  row: AssignedItemGroupRow,
  timezone: string,
): string | null => {
  const { eventDate } = row;
  if (!eventDate) return null;
  const name = eventDate.name?.trim();
  if (name) return name;
  return formatEventDate(new Date(eventDate.startsAt), timezone);
};

/** Short "Jun 15"-style date for status sub-lines / inspect rows. */
export const formatShortDate = (iso: string, timezone: string): string =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    month: "short",
    day: "numeric",
  }).format(new Date(iso));

/**
 * Status sub-line under the dot label. When issuing is enabled and the row has
 * issued copies, it reflects fulfillment ("Issued Jun 15" / "2 issued" /
 * "1 of 2 issued"); otherwise it shows when the group was assigned. In
 * production (issuing disabled) it always shows the assigned date.
 */
export const formatStatusSubline = (
  row: AssignedItemGroupRow,
  capabilities: AssignedItemsCapabilities,
  timezone: string,
  t: Translate,
): string => {
  const issue = capabilities.issuingEnabled ? row.issueSummary : null;
  if (issue && issue.issuedCount > 0) {
    if (issue.issuedCount < issue.total) {
      return t("attendees.items.subline.issuedOfTotal", {
        issued: issue.issuedCount,
        total: issue.total,
      });
    }
    if (row.quantity > 1) {
      return t("attendees.items.subline.issuedCount", {
        count: issue.issuedCount,
      });
    }
    if (issue.latest) {
      return t("attendees.items.subline.issuedOn", {
        date: formatShortDate(issue.latest.issuedAt, timezone),
      });
    }
  }
  return t("attendees.items.subline.assignedOn", {
    date: formatShortDate(row.createdAt, timezone),
  });
};
