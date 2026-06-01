import {
  decodeNumericCursor,
  encodeNumericCursor,
  type NumericCursorPayload,
} from "@/core/graphql/cursor";

export type EventsCursorSortField = "DATE" | "UPDATED";
export type EventsCursorPayload = NumericCursorPayload<EventsCursorSortField>;

const EVENTS_CURSOR_FIELDS = ["DATE", "UPDATED"] as const;

/** Encodes an events connection cursor for tests and module-level callers. */
export const encodeEventsCursor = (payload: EventsCursorPayload): string =>
  encodeNumericCursor(payload);

/** Decodes an events connection cursor and rejects sort-field mismatches. */
export const decodeEventsCursor = (
  cursor: string,
  expectedField: EventsCursorSortField,
): EventsCursorPayload | null =>
  decodeNumericCursor(cursor, EVENTS_CURSOR_FIELDS, expectedField);
