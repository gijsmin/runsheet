import type {
  Condition,
  ConditionalAttrs,
  ConditionValue,
} from "@runsheet/validation";
import type { BriefingData } from "./briefing-data";

const valueToText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
};

const scalar = (value: ConditionValue): string => {
  if (value.kind === "text") return value.text;
  if (value.kind === "enum") return value.value;
  if (value.kind === "id") return value.id;
  return "";
};

const listValues = (value: ConditionValue): string[] => {
  if (value.kind === "enumList") return value.values;
  if (value.kind === "idList") return value.ids;
  return [];
};

const evaluateOne = (condition: Condition, data: BriefingData): boolean => {
  const { source, field, operator, value } = condition;

  if (source === "attendee" && field === "status") {
    if (operator === "equals") return data.attendee.status === scalar(value);
    if (operator === "not_equals")
      return data.attendee.status !== scalar(value);
    return false;
  }
  if (source === "attendee" && field === "source") {
    if (operator === "equals") return data.attendee.source === scalar(value);
    if (operator === "not_equals")
      return data.attendee.source !== scalar(value);
    return false;
  }
  if (source === "guestlist" && field === "id") {
    if (operator === "equals") return data.guestlist.id === scalar(value);
    if (operator === "not_equals") return data.guestlist.id !== scalar(value);
    return false;
  }
  if (source === "attendee.customField") {
    const raw = data.customFieldValues.get(field);
    const present =
      raw !== undefined &&
      raw !== null &&
      raw !== "" &&
      (!Array.isArray(raw) || raw.length > 0);
    switch (operator) {
      case "exists":
        return present;
      case "not_exists":
        return !present;
      case "equals":
        return valueToText(raw) === scalar(value);
      case "not_equals":
        return valueToText(raw) !== scalar(value);
      case "includes":
        return Array.isArray(raw)
          ? raw.includes(scalar(value))
          : valueToText(raw) === scalar(value);
      case "not_includes":
        return Array.isArray(raw)
          ? !raw.includes(scalar(value))
          : valueToText(raw) !== scalar(value);
      default:
        return false;
    }
  }
  if (source === "assignedItems" && field === "item") {
    const ids = new Set(data.assignedItems.map((item) => item.itemId));
    switch (operator) {
      case "has_assigned_item":
        return ids.has(scalar(value));
      case "does_not_have_assigned_item":
        return !ids.has(scalar(value));
      case "has_any_assigned_item":
        return listValues(value).some((id) => ids.has(id));
      case "has_all_assigned_items":
        return listValues(value).every((id) => ids.has(id));
      default:
        return false;
    }
  }
  if (source === "assignedItems" && field === "category") {
    const categories = new Set(
      data.assignedItems
        .map((item) => item.category)
        .filter((category): category is string => category !== null),
    );
    if (operator === "has_any_assigned_item")
      return categories.has(scalar(value));
    return false;
  }

  // Unknown/stale source or field → false (the branch is hidden), per spec 0037.
  return false;
};

/**
 * Evaluates a visibility rule (a `conditional_content` block or a `section`'s
 * `visibility`) against the bounded bag (spec 0037), returning whether the
 * target should be **shown**. `ALL`/`ANY` over the briefing condition catalog; an
 * unknown or stale reference evaluates false. `mode: "hide"` ("Hide if these
 * match") inverts the result — hidden from the matching audience, shown to
 * everyone else. An empty rule is always shown (both modes hide nobody).
 */
export const evaluateConditional = (
  attrs: ConditionalAttrs,
  data: BriefingData,
): boolean => {
  if (attrs.conditions.length === 0) return true;
  const results = attrs.conditions.map((condition) =>
    evaluateOne(condition, data),
  );
  const matched =
    attrs.logic === "all" ? results.every(Boolean) : results.some(Boolean);
  return (attrs.mode ?? "show") === "hide" ? !matched : matched;
};
