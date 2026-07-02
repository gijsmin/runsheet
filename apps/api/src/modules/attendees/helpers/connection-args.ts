import {
  type AttendeesConnectionCursor,
  decodeAttendeesCursor,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

const DEFAULT_FIRST = 25;
const MAX_FIRST = 100;

/** Page size for the attendee-backed connections (`Event.attendees` / `Event.checkInRoster`). */
export const parseAttendeesFirst = (
  first: number | null | undefined,
): number => {
  const value = first ?? DEFAULT_FIRST;
  if (!Number.isInteger(value) || value < 1 || value > MAX_FIRST) {
    throw new ApiError("INVALID_INPUT", "Invalid page size");
  }
  return value;
};

/** Keyset cursor for the attendee-backed connections; a malformed cursor is rejected. */
export const parseAttendeesCursor = (
  after: string | null | undefined,
): AttendeesConnectionCursor | null => {
  if (!after) return null;
  const cursor = decodeAttendeesCursor(after);
  if (!cursor) throw new ApiError("INVALID_INPUT", "Invalid cursor");
  return cursor;
};
