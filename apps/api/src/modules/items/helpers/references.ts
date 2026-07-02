import type {
  Event,
  PerDateLimitInput,
  Repositories,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

export const assertValidItemEventDates = async (
  repos: Repositories,
  args: { event: Event; eventDateIds: readonly string[] },
): Promise<void> => {
  if (args.eventDateIds.length === 0) return;
  const rows = await repos.eventDates.findByIds({ ids: args.eventDateIds });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const allValid = args.eventDateIds.every((id) => {
    const row = byId.get(id);
    return (
      row !== undefined &&
      row.eventId === args.event.id &&
      row.workspaceId === args.event.workspaceId
    );
  });
  if (!allValid) {
    throw new ApiError("INVALID_INPUT", "Invalid event date reference", {
      path: ["eventDateIds"],
    });
  }
};

export const assertValidItemGuestlists = async (
  repos: Repositories,
  args: { event: Event; guestlistIds: readonly string[] },
): Promise<void> => {
  if (args.guestlistIds.length === 0) return;
  const rows = await repos.guestlists.findByIds({ ids: args.guestlistIds });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const allValid = args.guestlistIds.every((id) => {
    const row = byId.get(id);
    return (
      row !== undefined &&
      row.deletedAt === null &&
      row.eventId === args.event.id &&
      row.workspaceId === args.event.workspaceId
    );
  });
  if (!allValid) {
    throw new ApiError("INVALID_INPUT", "Invalid guestlist reference", {
      path: ["guestlistIds"],
    });
  }
};

/**
 * Validates per-date limit references against the item's event and workspace
 * and (when the effective scope is `selected`) against the post-write set of
 * `item_dates`. Returns the sanitized list with `limit <= 0` rows dropped.
 */
export const loadValidItemPerDateLimits = async (
  repos: Repositories,
  args: {
    event: Event;
    perDateLimits: readonly PerDateLimitInput[];
    /**
     * Effective event-date scope after the write. `null` means "all dates" —
     * any event date in the item's event/workspace is accepted. An array
     * (possibly empty) means "selected dates" — only ids in the set are
     * accepted.
     */
    effectiveSelectedDateIds: readonly string[] | null;
  },
): Promise<PerDateLimitInput[]> => {
  if (args.perDateLimits.length === 0) return [];
  const ids = args.perDateLimits.map((row) => row.eventDateId);
  const rows = await repos.eventDates.findByIds({ ids });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const selectedSet = args.effectiveSelectedDateIds
    ? new Set(args.effectiveSelectedDateIds)
    : null;

  for (const entry of args.perDateLimits) {
    const row = byId.get(entry.eventDateId);
    if (
      !row ||
      row.eventId !== args.event.id ||
      row.workspaceId !== args.event.workspaceId
    ) {
      throw new ApiError("INVALID_INPUT", "Invalid per-date limit reference", {
        path: ["perDateLimits"],
      });
    }
    if (selectedSet !== null && !selectedSet.has(entry.eventDateId)) {
      throw new ApiError(
        "INVALID_INPUT",
        "Per-date limit event date is not in the item's selected dates",
        { path: ["perDateLimits"] },
      );
    }
  }

  return args.perDateLimits.filter((row) => row.limit > 0);
};
