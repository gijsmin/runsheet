import type { BriefingAssignedItem, BriefingData } from "./briefing-data";
import type {
  AssignedItemGroup,
  AssignedItemRow,
  ResolvedAssignedItems,
} from "./model";

const ALL_DAYS_LABEL = "All event days";
const DATE_LESS_KEY = "__all__";
const UNCATEGORIZED_KEY = "__uncat__";
const NO_GROUP_KEY = "__none__";

type AssignedItemsConfig = {
  groupBy: "none" | "category" | "date";
  showStatus: boolean;
};

// The attendee's items — declined/revoked are not shown on the briefing.
const isVisible = (item: BriefingAssignedItem): boolean =>
  item.status !== "declined" && item.status !== "revoked";

const groupKeyOf = (
  item: BriefingAssignedItem,
  groupBy: AssignedItemsConfig["groupBy"],
): string => {
  if (groupBy === "date") return item.eventDateId ?? DATE_LESS_KEY;
  if (groupBy === "category") return item.category ?? UNCATEGORIZED_KEY;
  return NO_GROUP_KEY;
};

/**
 * Resolves the read-only assigned-items list (spec 0037, task 05). One row per
 * unit is aggregated to a quantity (`N × Item`); grouped by date ("All event
 * days" for date-less items), category, or not at all. Notes come from the item;
 * status is included only when `showStatus` (off in the briefing design). If no
 * visible item resolves, the block is omitted (returns null) — never a "No
 * items" message.
 */
export const resolveAssignedItemsBlock = (
  config: AssignedItemsConfig,
  data: BriefingData,
): ResolvedAssignedItems | null => {
  const visible = data.assignedItems.filter(isVisible);
  if (visible.length === 0) return null;

  // group key -> item id -> aggregated row (preserves first-seen item order).
  const byGroup = new Map<string, Map<string, AssignedItemRow>>();
  for (const item of visible) {
    const key = groupKeyOf(item, config.groupBy);
    const rows = byGroup.get(key) ?? new Map<string, AssignedItemRow>();
    byGroup.set(key, rows);
    const existing = rows.get(item.itemId);
    if (existing) {
      existing.quantity += 1;
    } else {
      rows.set(item.itemId, {
        quantity: 1,
        name: item.itemName,
        ...(item.note ? { note: item.note } : {}),
        ...(config.showStatus ? { status: item.status } : {}),
      });
    }
  }

  const labelFor = (key: string): string => {
    if (config.groupBy === "date") {
      if (key === DATE_LESS_KEY) return ALL_DAYS_LABEL;
      return (
        data.eventDates.find((date) => date.id === key)?.label ?? ALL_DAYS_LABEL
      );
    }
    if (config.groupBy === "category") {
      return key === UNCATEGORIZED_KEY ? "Other" : key;
    }
    return "";
  };

  const groups: AssignedItemGroup[] = [];
  const pushGroup = (key: string): void => {
    const rows = byGroup.get(key);
    if (rows) groups.push({ label: labelFor(key), items: [...rows.values()] });
  };

  if (config.groupBy === "date") {
    // Dated groups in event-date order, then the date-less "All event days".
    for (const date of data.eventDates) pushGroup(date.id);
    pushGroup(DATE_LESS_KEY);
  } else if (config.groupBy === "category") {
    for (const key of [...byGroup.keys()].sort()) pushGroup(key);
  } else {
    pushGroup(NO_GROUP_KEY);
  }

  return { type: "assigned_items", groups };
};
