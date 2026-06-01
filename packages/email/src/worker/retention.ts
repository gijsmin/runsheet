import type { Repositories } from "@runsheet/database";
import type { EmailWorkerConfig } from "./config";

export type RetentionSweepResult = {
  purgedBodies: number;
  cancelledStaleQueued: number;
};

/**
 * One retention sweep: clears body fields on rows whose `bodyPurgeAt` has
 * passed, and cancels queued rows older than `staleQueuedDays` that have never
 * been attempted.
 */
export const runRetentionSweep = async (
  repos: Repositories,
  config: Pick<
    EmailWorkerConfig,
    "cancelledBodyRetentionMs" | "staleQueuedDays"
  >,
  now: Date = new Date(),
): Promise<RetentionSweepResult> => {
  const purgedBodies = await repos.emailOutbox.purgeDueBodies(now);
  const staleCutoff = new Date(
    now.getTime() - config.staleQueuedDays * 24 * 60 * 60 * 1000,
  );
  const cancelledBodyPurgeAt = new Date(
    now.getTime() + config.cancelledBodyRetentionMs,
  );
  const cancelledStaleQueued = await repos.emailOutbox.cancelStaleQueued(
    staleCutoff,
    cancelledBodyPurgeAt,
  );
  return { purgedBodies, cancelledStaleQueued };
};
