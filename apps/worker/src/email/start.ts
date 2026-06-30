import type { DbProvider, Repositories } from "@runsheet/database";
import {
  createMailProvider,
  type MailProvider,
} from "@runsheet/email/provider";
import {
  createEmailWorker,
  type EmailWorker,
  type EmailWorkerConfig,
} from "@runsheet/email/worker";
import { logger } from "@runsheet/observability";

export type WorkerEmailConfig = {
  provider: "resend" | "capture";
  resendApiKey: string | null;
  backstop: { enabled: boolean; pollIntervalMs: number };
  worker: EmailWorkerConfig;
};

/**
 * Builds the worker's mail provider from config — shared by the
 * `email.send.requested.v1` stream handler and the durability backstop.
 */
export const createWorkerMailProvider = (
  config: WorkerEmailConfig,
): MailProvider =>
  config.provider === "resend"
    ? createMailProvider({
        provider: "resend",
        apiKey: config.resendApiKey ?? "",
      })
    : createMailProvider({ provider: "capture" });

/**
 * Starts the email outbox durability backstop: the in-process poller, run at a
 * coarse `pollIntervalMs` so it reconciles `email_outbox` rows a swallowed
 * publish stranded without competing with the stream consumer. The poller
 * claims via `FOR UPDATE SKIP LOCKED` and settles idempotently, so it cannot
 * double-send rows the stream consumer already delivered.
 */
export const startEmailOutboxBackstopWorker = (args: {
  db: DbProvider;
  repos: Repositories;
  provider: MailProvider;
  config: EmailWorkerConfig;
  pollIntervalMs: number;
}): EmailWorker => {
  const worker = createEmailWorker({
    db: args.db,
    repos: args.repos,
    provider: args.provider,
    config: { ...args.config, workerPollIntervalMs: args.pollIntervalMs },
    logger,
  });
  worker.start();
  return worker;
};
