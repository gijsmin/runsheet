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
