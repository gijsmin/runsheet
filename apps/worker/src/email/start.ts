import {
  createMailProvider,
  type MailProvider,
} from "@runsheet/email/provider";
import type { EmailWorkerConfig } from "@runsheet/email/worker";

export type WorkerEmailConfig = {
  provider: "resend" | "capture";
  resendApiKey: string | null;
  worker: EmailWorkerConfig;
};

/**
 * Builds the worker's mail provider from config — used by the
 * `email.send.requested.v1` push handler. The in-process email poller was
 * removed (processing is push-only); the package-level `createEmailWorker`
 * remains in `@runsheet/email/worker` for tests / manual tooling only.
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
