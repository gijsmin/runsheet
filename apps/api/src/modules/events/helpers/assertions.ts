import type { Event } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import { assertNonDeleted } from "@/core/errors/assertions";

export type ExistingEvent = Event & { deletedAt: null };
type EditableEvent = ExistingEvent & {
  status: Exclude<Event["status"], "archived">;
};

/** Throws `NOT_FOUND` when the event row is missing or deleted. */
export function assertEventExists(
  event: Event | null | undefined,
): asserts event is ExistingEvent {
  assertNonDeleted(event, "Event not found");
}

/**
 * Throws when the event cannot be mutated through update-style operations:
 * either it is deleted (`NOT_FOUND`) or it is archived (`INVALID_INPUT`).
 */
export function assertEventEditable(
  event: Event | null | undefined,
): asserts event is EditableEvent {
  assertEventExists(event);
  if (event.status === "archived") {
    throw new ApiError("INVALID_INPUT", "Event is archived");
  }
}
