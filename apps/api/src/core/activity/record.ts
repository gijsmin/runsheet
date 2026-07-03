import type { Repositories } from "@runsheet/database";
import { assertSafeActivityMetadata } from "./metadata";
import type { RecordActivityInput } from "./types";

/**
 * Records a sanitized activity row through the append-only activity log
 * repository. Rejects unsafe metadata before writing; defaults `summary` to ""
 * and `metadata` to `{}` without otherwise transforming caller input.
 *
 * Must be called inside a `ctx.db.transaction(async ({ repos }) => ...)`
 * callback so the activity row commits with the surrounding state change.
 * Pass the transaction's `repos`.
 */
export const recordActivity = async (
  repos: Repositories,
  input: RecordActivityInput,
): Promise<void> => {
  assertSafeActivityMetadata(input.metadata);
  await repos.activityLog.insert({
    workspaceId: input.workspaceId,
    eventId: input.eventId ?? null,
    actorType: input.actorType,
    actorUserId: input.actorUserId ?? null,
    actorLabel: input.actorLabel ?? null,
    type: input.type,
    summary: input.summary ?? "",
    targetType: input.targetType,
    targetId: input.targetId,
    metadata: input.metadata ?? {},
  });
};

/**
 * Records a `user`-actor activity row. Thin wrapper over {@link recordActivity}
 * that fixes `actorType: "user"` and requires `actorUserId`, so callers omit the
 * repeated actor line. Accepts an explicitly-`undefined` `metadata` (centralizing
 * the `exactOptionalPropertyTypes` spread) so callers can forward an optional
 * value without the per-call `...(x ? { metadata: x } : {})` idiom.
 */
export const recordUserActivity = (
  repos: Repositories,
  input: Omit<RecordActivityInput, "actorType" | "actorUserId" | "metadata"> & {
    actorUserId: string;
    metadata?: RecordActivityInput["metadata"] | undefined;
  },
): Promise<void> => {
  const { metadata, ...rest } = input;
  return recordActivity(repos, {
    ...rest,
    actorType: "user",
    ...(metadata !== undefined ? { metadata } : {}),
  });
};
