import type { Guestlist, Repositories } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

/**
 * Loads and validates the target guestlist for a create/move/update operation.
 * The guestlist must exist, be non-deleted, be `active` (not archived), and live
 * in the SAME event and workspace as the attendee. Any failure is a client error
 * (`INVALID_INPUT`) per spec 0029 §Validation Rules — a deleted, archived,
 * cross-event, or cross-workspace guestlist is never silently coerced.
 *
 * Shared by `create-attendee`, `change-attendee-guestlist`, and the guestlist-move
 * branch of `update-attendee` so the rule stays identical across entry points.
 * Accepts `Repositories` so callers can run it inside the mutation transaction.
 */
export const requireTargetGuestlist = async (
  repos: Repositories,
  args: { guestlistId: string; eventId: string; workspaceId: string },
): Promise<Guestlist> => {
  const guestlist = await repos.guestlists.findById(args.guestlistId);
  if (
    !guestlist ||
    guestlist.deletedAt !== null ||
    guestlist.eventId !== args.eventId ||
    guestlist.workspaceId !== args.workspaceId
  ) {
    throw new ApiError(
      "INVALID_INPUT",
      "Guestlist is not valid for this event",
      {
        path: ["guestlistId"],
      },
    );
  }
  if (guestlist.status !== "active") {
    throw new ApiError("INVALID_INPUT", "Guestlist is archived", {
      path: ["guestlistId"],
    });
  }
  return guestlist;
};
