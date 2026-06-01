import type { FastifyInstance } from "fastify";

export interface ShutdownDeps {
  closeDb: () => Promise<void>;
  shutdownObservability?: () => Promise<void>;
}

export const installSignalHandlers = (
  app: FastifyInstance,
  deps: ShutdownDeps,
): void => {
  let shuttingDown = false;

  const close = async (signal: NodeJS.Signals): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    app.log.info({ signal, msg: "Shutting down" });
    let exitCode = 0;
    try {
      await app.close();
      await deps.closeDb();
    } catch (err) {
      app.log.error({ err, msg: "Shutdown failed" });
      exitCode = 1;
    } finally {
      await deps.shutdownObservability?.();
      process.exit(exitCode);
    }
  };

  process.once("SIGTERM", () => {
    void close("SIGTERM");
  });
  process.once("SIGINT", () => {
    void close("SIGINT");
  });
};
