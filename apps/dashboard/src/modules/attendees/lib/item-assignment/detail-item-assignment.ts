/**
 * Attendee Detail adapter for the shared item-assignment table.
 *
 * Merges the eligible item catalog with the attendee's already-assigned items so
 * the allocation matrix shows a row for every relevant item — including ones a
 * read-only viewer's paused item query would otherwise drop. Pure (no React /
 * GraphQL) — unit-tested directly.
 */

import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";
import type { AssignedItemGroup } from "@/modules/attendees/lib/attendee-detail-items";

/**
 * The matrix rows = all items the attendee can be assigned (the eligible
 * catalog), plus a synthesized row for any already-assigned item missing from it
 * — e.g. a read-only viewer whose item query is paused, or an item no longer
 * eligible. Without this a viewer who can't assign would see an empty matrix even
 * with items assigned. A synthesized row's availability comes from its existing
 * allocations (it only needs to render the cells that hold copies).
 */
export const mergeAssignableItemRows = (
  eligibleItems: readonly AssignableItemOption[],
  groups: readonly AssignedItemGroup[],
): AssignableItemOption[] => {
  const eligibleIds = new Set(eligibleItems.map((item) => item.id));
  const merged: AssignableItemOption[] = [...eligibleItems];
  for (const group of groups) {
    if (eligibleIds.has(group.itemId)) continue;
    const dateAllocations = group.allocations.filter(
      (allocation) => allocation.eventDateId !== null,
    );
    const supportsDates = dateAllocations.length > 0;
    merged.push({
      id: group.itemId,
      name: group.name,
      category: group.category,
      icon: group.icon,
      color: group.color,
      supportsDates,
      dates: supportsDates
        ? dateAllocations.map((allocation) => ({
            id: allocation.eventDateId as string,
            label:
              allocation.eventDateLabel ?? (allocation.eventDateId as string),
            weekday: null,
            dayLabel: allocation.eventDateLabel,
            isShowDay: allocation.eventDateIsShowDay,
          }))
        : [],
    });
  }
  return merged;
};
