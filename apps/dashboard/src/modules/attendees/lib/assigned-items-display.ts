import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import { formatEventDate } from "@/modules/events/lib/event-display";

/** Minimal user shape carried by `AssignedItem.createdBy` (no email selected). */
export type SourceAssigner = {
  firstName?: string | null;
  lastName?: string | null;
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
