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
      return data.assignedItems
        .map((item) => item.itemName.trim())
        .filter((name) => name !== "")
        .join(", ");
    default:
      return "";
  }
};
