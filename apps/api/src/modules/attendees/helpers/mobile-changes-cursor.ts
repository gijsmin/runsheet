import { ApiError } from "@/core/errors/api-error";

/**
 * Keyset cursor for the `mobileEventChanges` feed. `updatedAtIso` is the
 * microsecond-precision UTC text produced by the repository's `to_char` read
 * (postgres.js truncates `timestamptz` to millisecond `Date`s, so the original
 * string is carried through losslessly); `id` breaks ties within a timestamp.
 */
export type MobileEventChangesCursor = {
  updatedAtIso: string;
  id: string;
};

const UUID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Encodes the change-feed keyset cursor as opaque URL-safe base64 JSON. */
export const encodeMobileEventChangesCursor = (
  cursor: MobileEventChangesCursor,
): string =>
  Buffer.from(
    JSON.stringify({ u: cursor.updatedAtIso, id: cursor.id }),
    "utf8",
  ).toString("base64url");

/**
 * Cursor for a bare instant, with no row to anchor the tie-break on. The
 * minimum uuid sorts below every real id, so the keyset resumes at every row
 * stamped at or after `updatedAtIso` — the inclusive boundary a lagged resume
 * watermark needs.
 */
export const cursorAtInstant = (
  updatedAtIso: string,
): MobileEventChangesCursor => ({
  updatedAtIso,
  id: "00000000-0000-0000-0000-000000000000",
});

/**
 * Decodes a change-feed cursor; anything malformed (bad base64/JSON, missing
 * fields, non-parsing timestamp, non-uuid id) rejects with `INVALID_INPUT` so
 * garbage never reaches the SQL `::timestamptz` / uuid casts.
 */
export const parseMobileEventChangesCursor = (
  after: string | null | undefined,
): MobileEventChangesCursor | null => {
  if (!after) return null;
  const cursor = decode(after);
  if (!cursor) throw new ApiError("INVALID_INPUT", "Invalid cursor");
  return cursor;
};

const decode = (cursor: string): MobileEventChangesCursor | null => {
  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    );
    if (typeof parsed !== "object" || parsed === null) return null;
    const { u, id } = parsed as { u?: unknown; id?: unknown };
    if (typeof u !== "string" || Number.isNaN(new Date(u).getTime())) {
      return null;
    }
    if (typeof id !== "string" || !UUID_PATTERN.test(id)) return null;
    return { updatedAtIso: u, id };
  } catch {
    return null;
  }
};
