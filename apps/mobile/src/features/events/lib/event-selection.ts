import type { LocalEvent } from "../event.types";

/**
 * Default event context for the attendee tab:
 * currently running event → nearest upcoming → none. Pure and unit-tested;
 * the provider persists an explicit user choice per workspace over this.
 */
export const resolveDefaultEventId = (
  events: readonly LocalEvent[],
): string | null => {
  const current = events.find((event) => event.scheduleState === "CURRENT");
  if (current) return current.id;

  const upcoming = events
    .filter(
      (event) =>
        event.scheduleState === "UPCOMING" && event.firstStartsAt !== null,
    )
    .sort((a, b) =>
      (a.firstStartsAt ?? "").localeCompare(b.firstStartsAt ?? ""),
    );
  const [nearest] = upcoming;
  return nearest?.id ?? null;
};
