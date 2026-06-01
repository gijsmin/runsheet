import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import type { DbProvider, Repositories } from "@runsheet/database";
import type { Logger } from "@runsheet/observability";
import type { MailProvider } from "../provider";
import type { EmailWorkerConfig } from "./config";
import { tickOnce } from "./tick";

export type EmailWorker = {
  readonly workerId: string;
  start(): void;
  stop(): Promise<void>;
};

export type CreateEmailWorkerOptions = {
  db: DbProvider;
  repos: Repositories;
  provider: MailProvider;
  config: EmailWorkerConfig;
  logger: Logger;
  /** Optional id override; defaults to `<hostname>-<pid>-<uuid>`. */
  workerId?: string;
};

/**
 * In-process polling worker. Calls `tickOnce` on an interval and tracks
 * in-flight ticks for graceful shutdown. Multiple instances coexist safely via
 * `SKIP LOCKED` at the repo layer.
 */
export const createEmailWorker = (
  options: CreateEmailWorkerOptions,
): EmailWorker => {
  const workerId =
    options.workerId ?? `${hostname()}-${process.pid}-${randomUUID()}`;
  const tickCount = { value: 0 };
  let timer: ReturnType<typeof setInterval> | null = null;
  let stopping = false;
  let inFlight = 0;
  let resolveStopped: (() => void) | null = null;

  const runTick = async (): Promise<void> => {
    if (stopping) return;
    if (inFlight > 0) {
      options.logger.debug({
        msg: "email_worker_tick_skipped",
        workerId,
        reason: "tick_in_flight",
      });
      return;
    }
    inFlight += 1;
    try {
      await tickOnce({
        db: options.db,
        repos: options.repos,
        provider: options.provider,
        config: options.config,
        logger: options.logger,
        workerId,
        tickCount,
      });
    } catch (err) {
      options.logger.error({
        err,
        msg: "email_worker_tick_failed",
        workerId,
      });
    } finally {
      inFlight -= 1;
      if (stopping && inFlight === 0) resolveStopped?.();
    }
  };

  return {
    workerId,
    start() {
      if (timer) return;
      timer = setInterval(() => {
        void runTick();
      }, options.config.workerPollIntervalMs);
      void runTick();
      options.logger.info({
        msg: "email_worker_started",
        workerId,
        pollIntervalMs: options.config.workerPollIntervalMs,
        concurrency: options.config.workerConcurrency,
      });
    },
    stop() {
      return new Promise<void>((resolve) => {
        stopping = true;
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
        if (inFlight === 0) {
          options.logger.info({ msg: "email_worker_stopped", workerId });
          resolve();
          return;
        }
        resolveStopped = () => {
          options.logger.info({ msg: "email_worker_stopped", workerId });
          resolve();
        };
      });
    },
  };
};
