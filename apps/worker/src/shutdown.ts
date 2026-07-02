import { logger } from "@runsheet/observability";

export type ShutdownHooks = {
  stopStreamConsumers?: () => Promise<void> | void;
  stopEmailOutboxBackstopWorker?: () => Promise<void> | void;
  stopBillingOutboxBackstopWorker?: () => Promise<void> | void;
  stopOverLimitReconciliationWorker?: () => Promise<void> | void;
  stopWorkerMetrics?: () => Promise<void> | void;
  stopHealth?: () => Promise<void> | void;
  closeDb: () => Promise<void>;
  shutdownObservability?: () => Promise<void>;
};

export type ShutdownController = {
  readonly isShuttingDown: boolean;
};

/** Installs process shutdown handlers that read the latest runtime hooks lazily. */
export const installSignalHandlers = (
  getHooks: () => ShutdownHooks,
): ShutdownController => {
  let shuttingDown = false;

  const shutdown = async (reason: string, exitCode: number): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    const hooks = getHooks();
    logger.info({ reason, msg: "Worker shutdown initiated" });
    let code = exitCode;
    try {
      await hooks.stopStreamConsumers?.();
      await hooks.stopEmailOutboxBackstopWorker?.();
      await hooks.stopBillingOutboxBackstopWorker?.();
      await hooks.stopOverLimitReconciliationWorker?.();
      await hooks.stopWorkerMetrics?.();
      await hooks.stopHealth?.();
      await hooks.closeDb();
      logger.info({ msg: "Worker shutdown complete" });
    } catch (err) {
      logger.error({ err, msg: "Worker shutdown failed" });
      code = 1;
    } finally {
      await hooks.shutdownObservability?.();
      process.exit(code);
    }
  };

  process.once("SIGTERM", () => void shutdown("SIGTERM", 0));
  process.once("SIGINT", () => void shutdown("SIGINT", 0));
  process.once("unhandledRejection", (err) => {
    logger.error({ err, msg: "Worker unhandledRejection; shutting down" });
    void shutdown("unhandledRejection", 1);
  });
  process.once("uncaughtException", (err) => {
    logger.error({ err, msg: "Worker uncaughtException; shutting down" });
    void shutdown("uncaughtException", 1);
  });

  return {
    get isShuttingDown() {
      return shuttingDown;
    },
  };
};
