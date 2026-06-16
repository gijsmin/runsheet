import type { useTranslation } from "@runsheet/i18n";
import type {
  AssignableItemOption,
  AssignedItemGroupRow,
  AssignedItemStatus,
  AssignedItemsCapabilities,
  EventDateOption,
  GroupableAssignedItem,
} from "@/modules/attendees/lib/assigned-items-types";
import { formatEventDate } from "@/modules/events/lib/event-display";

type Translate = ReturnType<typeof useTranslation>;

/** Minimal user shape carried by `AssignedItem.createdBy` (no email selected). */
export type SourceAssigner = {
  firstName?: string | null;
  lastName?: string | null;
};

/** Source assigned-item shape from the attendee detail query (foundation fields). */
export type SourceAssignedItem = {
  id: string;
  status: AssignedItemStatus;
  createdAt: string;
  updatedAt?: string | null;
  createdBy?: SourceAssigner | null;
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

/**
 * Formats an assigner as "first name + last initial" (e.g. "Jules R."), the
 * same compact style as the mock `issuedByName`. Falls back to the first name
 * alone, and to `null` when no name is available (the caller then shows the
 * date-only subline). `createdBy.email` is intentionally not selected, so we
 * cannot reuse the members `formatUserName` helper here. Never invents a name.
 */
export const formatAssignerName = (
  createdBy: SourceAssigner | null | undefined,
): string | null => {
  const first = createdBy?.firstName?.trim();
  const lastInitial = createdBy?.lastName?.trim()?.[0]?.toUpperCase();
  if (first && lastInitial) return `${first} ${lastInitial}.`;
  if (first) return first;
  return null;
};

/** Title-cases a GraphQL `ItemCategory` enum value, e.g. ACCESS → "Access". */
const humanizeItemCategory = (category: string): string => {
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
    assignedByName: formatAssignerName(item.createdBy),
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
  isShowDay?: boolean;
};

/** Short uppercased weekday in the event tz, e.g. "FRI". */
const formatWeekday = (date: Date, timezone: string): string =>
  new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday: "short" })
    .format(date)
    .toUpperCase();

/** Compact day-first label in the event tz, e.g. "21 Jun". */
const formatDayMonth = (date: Date, timezone: string): string => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    day: "numeric",
    month: "short",
  }).formatToParts(date);
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  return `${day} ${month}`.trim();
};

/**
 * Event date → date selector option. The `weekday` always comes from the date's
 * `startsAt` (so even a named date like "Show Day 1" shows its FRI/SAT prefix,
 * matching the design); the `dayLabel` is the custom name when present, else the
 * formatted day ("21 Jun"). `label` stays the full accessible string.
 */
export const toEventDateOption = (
  date: SourceEventDate,
  timezone: string,
): EventDateOption => {
  const parsed = new Date(date.startsAt);
  const named = date.name?.trim();
  return {
    id: date.id,
    label: named || formatEventDate(parsed, timezone),
    weekday: formatWeekday(parsed, timezone),
    dayLabel: named || formatDayMonth(parsed, timezone),
    isShowDay: date.isShowDay ?? false,
  };
};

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
  sortOrder: number;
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
    sortOrder: item.sortOrder,
    supportsDates,
    dates: supportsDates ? toEventDateOptions(item.dates, timezone) : [],
  };
};

/** Date label for a row: the event-date name, else the formatted date, else null. */
export const formatRowDateLabel = (
  row: AssignedItemGroupRow,
  timezone: string,
): string | null => {
  if (row.contexts.length !== 1) return null;
  const eventDate = row.contexts[0]?.eventDate ?? null;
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
  const date = formatShortDate(row.createdAt, timezone);
  if (row.assignedByName) {
    return t("attendees.items.subline.assignedBy", {
      date,
      name: row.assignedByName,
    });
  }
  return t("attendees.items.subline.assignedOn", { date });
};

/**
 * Issued-fulfillment suffix for the inspect Status row (e.g. "2 of 2 issued"),
 * shown next to the status label on multi-copy groups per the inspect design.
 * Single-copy groups carry their issue detail in a dedicated "Issued" row
 * instead, so this returns null for them (and when issuing is disabled or
 * nothing is issued).
 */
export const formatInspectIssuedSuffix = (
  row: AssignedItemGroupRow,
  capabilities: AssignedItemsCapabilities,
  t: Translate,
): string | null => {
  if (row.quantity <= 1) return null;
  const issue = capabilities.issuingEnabled ? row.issueSummary : null;
  if (!issue || issue.issuedCount === 0) return null;
  return t("attendees.items.subline.issuedOfTotal", {
    issued: issue.issuedCount,
    total: issue.total,
  });
};
