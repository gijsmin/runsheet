import { ApiError } from "@/core/errors/api-error";

/** Key-name patterns that must never appear in activity metadata. */
const DISALLOWED_ACTIVITY_METADATA_KEY_PATTERNS = [
  /token/i,
  /hash/i,
  /password/i,
  /secret/i,
  /cookie/i,
  /authorization/i,
  // Bearer access keys (0037 attendee key, 0032 order portal key) and any
  // URL that could embed one.
  /access[_-]?key/i,
  /^key$/i,
  /portal[_-]?url/i,
  /portal[_-]?link/i,
  /storage[_-]?key/i,
  /raw[_-]?url/i,
  /^url$/i,
  /file[_-]?url/i,
  /download[_-]?url/i,
  /storage[_-]?url/i,
  /invite[_-]?link/i,
  /payment[_-]?method/i,
  /payment[_-]?intent/i,
  /charge[_-]?id/i,
  /receipt[_-]?url/i,
  /billing[_-]?details/i,
  /billing[_-]?address/i,
  /fingerprint/i,
  /authorization[_-]?code/i,
  /network[_-]?transaction/i,
  /checks/i,
  /funding/i,
  /^card$/i,
  /card[_-]?id/i,
] as const;

/**
 * Throws `ApiError("INTERNAL_SERVER_ERROR")` when activity metadata contains a
 * key matching the disallowed key-name patterns. Recurses into nested objects
 * and arrays. Pure validation; never mutates input and never includes the
 * rejected value in the error details — the value is what we are protecting.
 */
export const assertSafeActivityMetadata = (
  metadata: unknown,
  path = "metadata",
): void => {
  if (metadata === null || metadata === undefined) return;
  if (Array.isArray(metadata)) {
    for (let i = 0; i < metadata.length; i++) {
      assertSafeActivityMetadata(metadata[i], `${path}[${i}]`);
    }
    return;
  }
  if (typeof metadata !== "object") return;

  for (const [key, value] of Object.entries(metadata)) {
    if (
      DISALLOWED_ACTIVITY_METADATA_KEY_PATTERNS.some((pattern) =>
        pattern.test(key),
      )
    ) {
      throw new ApiError("INTERNAL_SERVER_ERROR", "Unsafe activity metadata", {
        details: { path: `${path}.${key}`, key },
      });
    }
    assertSafeActivityMetadata(value, `${path}.${key}`);
  }
};
