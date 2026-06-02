import type {
  AttendeesConnectionCursor,
  SerializedAttendeesCursor,
} from "./attendees.types";

/** Encodes the grouped-listing keyset cursor as an opaque URL-safe base64 string. */
export const encodeAttendeesCursor = (
  cursor: AttendeesConnectionCursor,
): string =>
  Buffer.from(
    JSON.stringify({
      s: cursor.statusOrder,
      d: cursor.displayNumber,
      i: cursor.id,
    }),
    "utf8",
  ).toString("base64url");

/** Decodes and validates the grouped-listing keyset cursor; returns null when malformed. */
export const decodeAttendeesCursor = (
  cursor: string,
): AttendeesConnectionCursor | null => {
  try {
    const parsed = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    ) as SerializedAttendeesCursor;
    if (
      typeof parsed.s !== "number" ||
      !Number.isInteger(parsed.s) ||
      typeof parsed.d !== "number" ||
      !Number.isInteger(parsed.d) ||
      typeof parsed.i !== "string" ||
      parsed.i.length === 0
    ) {
      return null;
    }
    return { statusOrder: parsed.s, displayNumber: parsed.d, id: parsed.i };
  } catch {
    return null;
  }
};
