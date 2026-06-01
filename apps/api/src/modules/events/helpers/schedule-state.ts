import type { EventScheduleState } from "@generated/resolvers";
import type { EventStatus } from "@runsheet/database";

/**
 * Derives the GraphQL schedule state from an event's status and its date
 * windows. Returns `null` when the event is not active or has no dates.
 * Boundary semantics: `startsAt === now` and `endsAt === now` both produce
 * `CURRENT`.
 */
export const deriveScheduleState = (args: {
  status: EventStatus;
  dates: ReadonlyArray<{ startsAt: Date; endsAt: Date }>;
  now?: Date;
}): EventScheduleState | null => {
  if (args.status !== "active") return null;
  if (args.dates.length === 0) return null;

  const now = args.now ?? new Date();
  const nowMs = now.getTime();
  const minStartsAt = Math.min(...args.dates.map((d) => d.startsAt.getTime()));
  const maxEndsAt = Math.max(...args.dates.map((d) => d.endsAt.getTime()));

  if (minStartsAt > nowMs) return "UPCOMING";
  if (maxEndsAt < nowMs) return "PAST";
  return "CURRENT";
};
