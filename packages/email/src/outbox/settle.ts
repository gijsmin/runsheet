import type { Repositories } from "@runsheet/database";
import { registry } from "../registry";
import type { TemplateKey } from "../types";
import type { EmailWorkerConfig } from "../worker/config";

/** Resolves the body retention for a known templateKey, falling back to 1 day. */
const resolveBodyRetentionMs = (templateKey: string): number => {
  const entry = registry[templateKey as TemplateKey];
  return entry ? entry.bodyRetentionMs : 24 * 60 * 60 * 1000;
};

export type MarkSentArgs = {
  id: string;
  workerId: string;
  templateKey: string;
  provider: "resend" | "capture";
  providerMessageId: string | null;
  now: Date;
};

// Returns false when the lease was lost (row reclaimed by another worker).
export const markSent = async (
  repos: Repositories,
  args: MarkSentArgs,
): Promise<boolean> => {
  const bodyPurgeAt = new Date(
    args.now.getTime() + resolveBodyRetentionMs(args.templateKey),
  );
  return repos.emailOutbox.markSent({
    id: args.id,
    workerId: args.workerId,
    provider: args.provider,
    providerMessageId: args.providerMessageId,
    sentAt: args.now,
    bodyPurgeAt,
  });
};

export type MarkFailedArgs = {
  id: string;
  workerId: string;
  config: Pick<EmailWorkerConfig, "failedBodyRetentionMs">;
  errorCode: string;
  errorMessageRedacted: string;
  now: Date;
};

export const markFailed = async (
  repos: Repositories,
  args: MarkFailedArgs,
): Promise<boolean> => {
  const bodyPurgeAt = new Date(
    args.now.getTime() + args.config.failedBodyRetentionMs,
  );
  return repos.emailOutbox.markFailed({
    id: args.id,
    workerId: args.workerId,
    failedAt: args.now,
    errorCode: args.errorCode,
    errorMessageRedacted: args.errorMessageRedacted,
    bodyPurgeAt,
  });
};

export type ScheduleRetryArgs = {
  id: string;
  workerId: string;
  attempts: number;
  nextAttemptAt: Date;
  errorCode: string;
  errorMessageRedacted: string;
};

export const scheduleRetry = async (
  repos: Repositories,
  args: ScheduleRetryArgs,
): Promise<boolean> => repos.emailOutbox.scheduleRetry(args);
