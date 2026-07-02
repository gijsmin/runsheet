import type { ActivityLog, Db } from "@runsheet/database";
import { activityLog } from "@runsheet/database";
import { asc, eq } from "drizzle-orm";
import { expect } from "vitest";

const SENSITIVE_KEY_PATTERNS: ReadonlyArray<RegExp> = [
  /token/i,
  /hash/i,
  /password/i,
  /secret/i,
  /cookie/i,
  /authorization/i,
  /storage[_-]?key/i,
  /raw[_-]?url/i,
  /file[_-]?url/i,
  /download[_-]?url/i,
  /storage[_-]?url/i,
  /invite[_-]?link/i,
];

/** Lists every activity row for a workspace ordered by createdAt ascending. */
export const listActivityForWorkspace = async (
  db: Db,
  args: { workspaceId: string },
): Promise<ActivityLog[]> =>
  db
    .select()
    .from(activityLog)
    .where(eq(activityLog.workspaceId, args.workspaceId))
    .orderBy(asc(activityLog.createdAt));

/**
 * Collects every string VALUE anywhere in activity metadata (lowercased) so a
 * test can assert raw free-text/PII never appears. Marker KEYS like
 * `name`/`email` (e.g. `{ name: { changed: true } }`) are allowed; the content
 * a user typed must never be present.
 */
export const metadataStringValues = (value: unknown): string[] => {
  if (typeof value === "string") return [value.toLowerCase()];
  if (Array.isArray(value)) return value.flatMap(metadataStringValues);
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap(
      metadataStringValues,
    );
  }
  return [];
};

/**
 * Asserts that no activity row's metadata contains a key matching the
 * sensitive-key denylist (recurses into nested objects and arrays). Also
 * rejects the exact key `url` since safe references should use a specific
 * snake_case name.
 */
export const expectNoSensitiveActivityMetadata = (
  rows: ReadonlyArray<{ metadata: Record<string, unknown> | unknown }>,
): void => {
  for (const row of rows) {
    assertSafe(row.metadata, "metadata");
  }
};

const assertSafe = (value: unknown, path: string): void => {
  if (value === null || value === undefined) return;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      assertSafe(value[i], `${path}[${i}]`);
    }
    return;
  }
  if (typeof value !== "object") return;
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const matched =
      key === "url" ||
      SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));
    expect(matched, `disallowed activity metadata key at ${path}.${key}`).toBe(
      false,
    );
    assertSafe(child, `${path}.${key}`);
  }
};
