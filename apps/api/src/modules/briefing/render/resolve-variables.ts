import { isVariableAllowedForType } from "@runsheet/validation";
import type { BriefingData } from "./briefing-data";

const TEMPLATE_TYPE = "briefing_page" as const;

/**
 * Display projection for variable/condition/detail values: null/undefined → "",
 * arrays → joined non-empty display values, objects → "" (never
 * "[object Object]"), anything else → String.
 */
export const valueToText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) {
    return value
      .map(valueToText)
      .filter((part) => part !== "")
      .join(", ");
  }
  if (typeof value === "object") return "";
  return String(value);
};

const splitName = (name: string): { first: string; rest: string } => {
  const trimmed = name.trim();
  const index = trimmed.indexOf(" ");
  if (index === -1) return { first: trimmed, rest: "" };
  return {
    first: trimmed.slice(0, index),
    rest: trimmed.slice(index + 1).trim(),
  };
};

const assignedItemDateLabel = (
  date: BriefingData["eventDates"][number],
  timeZone: string | undefined,
): string => {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      ...(timeZone ? { timeZone } : {}),
    }).format(date.startsAt);
  } catch {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(date.startsAt);
  }
};

const formatAssignedItemLines = (
  label: string,
  items: BriefingData["assignedItems"],
): string[] => {
  const counts = new Map<string, number>();
  for (const item of items) {
    const name = item.itemName.trim();
    if (name === "") continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  if (counts.size === 0) return [];
  return [
    label,
    ...[...counts.entries()].map(([name, count]) => `${count} × ${name}`),
  ];
};

const assignedItemsList = (data: BriefingData): string => {
  const namedItems = data.assignedItems.filter(
    (item) => item.itemName.trim() !== "",
  );
  if (data.eventDates.length === 0) {
    return namedItems.map((item) => item.itemName.trim()).join(", ");
  }

  const dateById = new Map(data.eventDates.map((date) => [date.id, date]));
  const groups: string[] = [];
  const datedItems = new Map<string, BriefingData["assignedItems"]>();
  const allEventItems: BriefingData["assignedItems"] = [];

  for (const item of namedItems) {
    if (item.eventDateId && dateById.has(item.eventDateId)) {
      const current = datedItems.get(item.eventDateId) ?? [];
      current.push(item);
      datedItems.set(item.eventDateId, current);
    } else {
      allEventItems.push(item);
    }
  }

  for (const date of [...data.eventDates].sort(
    (a, b) => a.startsAt.getTime() - b.startsAt.getTime(),
  )) {
    const items = datedItems.get(date.id) ?? [];
    const lines = formatAssignedItemLines(
      assignedItemDateLabel(date, data.event.timezone),
      items,
    );
    if (lines.length > 0) groups.push(lines.join("\n"));
  }

  const allEventLines = formatAssignedItemLines(
    "All event days",
    allEventItems,
  );
  if (allEventLines.length > 0) groups.push(allEventLines.join("\n"));

  return groups.join("\n\n");
};

/**
 * Resolves a `{scope, key}` variable to a string from the bounded bag — but only
 * if allowed for `briefing_page` (`variable-catalog.ts`). Off-catalog, or
 * catalog-allowed but with no live data source yet (e.g. `event.date`,
 * `guestlist.callTime`, `credential.*`), resolves to "" gracefully — never an
 * error (spec 0037 §Rendering Behavior).
 */
export const resolveBriefingVariable = (
  ref: { scope: string; key: string },
  data: BriefingData,
): string => {
  if (!isVariableAllowedForType(ref.scope, ref.key, TEMPLATE_TYPE)) return "";

  if (ref.scope === "attendee.customField") {
    return valueToText(data.customFieldValues.get(ref.key));
  }

  switch (`${ref.scope}.${ref.key}`) {
    case "event.name":
      return data.event.name ?? "";
    case "guestlist.name":
      return data.guestlist.name ?? "";
    case "attendee.email":
      return data.attendee.email ?? "";
    case "attendee.fullName":
      return data.attendee.name ?? "";
    case "attendee.firstName":
      return splitName(data.attendee.name).first;
    case "attendee.lastName":
      return splitName(data.attendee.name).rest;
    case "assignedItems.count":
      return String(data.assignedItems.length);
    case "assignedItems.list":
      return assignedItemsList(data);
    default:
      return "";
  }
};
