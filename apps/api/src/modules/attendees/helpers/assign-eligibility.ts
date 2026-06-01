import type { Attendee, Item, Repositories } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

/**
 * Item assignment eligibility, derived entirely from the 0027 item record
 * (spec 0029 §Validation Rules; `docs/domains/items.md` §"Item Assignment",
 * §"Assignment Scope", §"Guestlist Targeting", §Invariants). The item and the
 * `event_date_id` are resolved inside the caller's transaction so the checks
 * read the committed item-targeting/date rows.
 *
 * Enforced (all `INVALID_INPUT`, since these are client choices, not auth):
 * - item exists, is NOT soft-deleted, and belongs to the SAME event as the
 *   attendee (`docs/domains/items.md` Invariant: "The assigned item attendee
 *   must belong to the same event as the item");
 * - the item's assignment scope INCLUDES attendees (`attendees` or
 *   `attendees_and_orders`); an `orders`/`operational`-scoped item is not an
 *   attendee assignment in this slice;
 * - the item's guestlist targeting ALLOWS the attendee's CURRENT guestlist —
 *   no targeting rows means all (non-deleted) guestlists in the event, one or
 *   more rows means only those guestlists;
 * - when `eventDateId` is provided, it is an event date of the SAME event AND
 *   the item's date scoping allows it: a `not_date_specific` item accepts no
 *   date, and a `specific_dates` item accepts only its targeted dates.
 *
 * Per-date and item-wide quantity limits are NOT enforced here — 0029 ships the
 * assigned-items foundation only and defers allocation/limits to later specs
 * (spec 0029 Open Questions; `docs/domains/items.md` quantity-limit notes).
 *
 * Returns the resolved item so the caller can record `item_id` in activity.
 */
export const resolveAssignableItem = async (args: {
  repos: Repositories;
  attendee: Attendee;
  itemId: string;
  eventDateId: string | null;
}): Promise<{ item: Item }> => {
  const { repos, attendee } = args;

  const item = await repos.items.findById(args.itemId);
  if (
    !item ||
    item.deletedAt !== null ||
    item.eventId !== attendee.eventId ||
    item.workspaceId !== attendee.workspaceId
  ) {
    throw new ApiError("INVALID_INPUT", "Item is not valid for this event", {
      path: ["itemId"],
    });
  }

  const scope = item.assignmentScope ?? "attendees";
  if (scope !== "attendees" && scope !== "attendees_and_orders") {
    throw new ApiError(
      "INVALID_INPUT",
      "Item cannot be assigned to attendees",
      { path: ["itemId"] },
    );
  }

  await assertItemTargetsGuestlist(repos, item, attendee.guestlistId);
  await assertEventDateAllowed(repos, item, attendee, args.eventDateId);

  return { item };
};

/**
 * Guestlist-targeting gate. No targeting rows = the item applies to all
 * guestlists in its event, so any current guestlist is allowed. With rows, the
 * attendee's current guestlist must be one of them.
 */
const assertItemTargetsGuestlist = async (
  repos: Repositories,
  item: Item,
  guestlistId: string,
): Promise<void> => {
  const targets = await repos.itemGuestlists.listByItemIds({
    itemIds: [item.id],
  });
  if (targets.length === 0) return;
  if (targets.some((target) => target.guestlistId === guestlistId)) return;
  throw new ApiError(
    "INVALID_INPUT",
    "Item is not available for the attendee's guestlist",
    { path: ["itemId"] },
  );
};

/**
 * Date-scoping gate. A `not_date_specific` item accepts no `event_date_id`; a
 * `specific_dates` item accepts only an event date of the same event that is one
 * of its targeted dates. An omitted `event_date_id` is always allowed (the
 * assignment simply records no date).
 */
const assertEventDateAllowed = async (
  repos: Repositories,
  item: Item,
  attendee: Attendee,
  eventDateId: string | null,
): Promise<void> => {
  if (eventDateId === null) return;

  if (item.appliesToMode === "not_date_specific") {
    throw new ApiError(
      "INVALID_INPUT",
      "Item is not date-specific; an event date cannot be assigned",
      { path: ["eventDateId"] },
    );
  }

  const eventDate = await repos.eventDates.findById(eventDateId);
  if (
    !eventDate ||
    eventDate.eventId !== attendee.eventId ||
    eventDate.workspaceId !== attendee.workspaceId
  ) {
    throw new ApiError(
      "INVALID_INPUT",
      "Event date is not valid for this event",
      {
        path: ["eventDateId"],
      },
    );
  }

  const itemDates = await repos.itemDates.listByItemIds({ itemIds: [item.id] });
  if (!itemDates.some((row) => row.eventDateId === eventDateId)) {
    throw new ApiError(
      "INVALID_INPUT",
      "Event date is not in the item's date scope",
      { path: ["eventDateId"] },
    );
  }
};
