import { logger } from "@runsheet/observability";
import type { FastifyInstance } from "fastify";
import { createAppContext } from "@/app/app-context";
import { buildApp } from "@/app/build-app";
import { env } from "@/app/config";
import { installSignalHandlers } from "@/app/shutdown";

export type ApiServerOptions = {
  shutdownObservability?: () => Promise<void>;
};

export const start = async (options: ApiServerOptions = {}): Promise<void> => {
  const appContext = createAppContext();

  let app: FastifyInstance | null = null;
  try {
    app = await buildApp(appContext);
    installSignalHandlers(app, {
      closeDb: appContext.db.closeDb,
      ...(options.shutdownObservability
        ? { shutdownObservability: options.shutdownObservability }
        : {}),
    });
    await app.listen({ port: env.port, host: env.HOST });

    app.log.info({
      port: env.port,
      host: env.HOST,
      msg: "API server started",
    });
  } catch (err) {
    const log = app?.log ?? logger;
    log.error({ err, msg: "Failed to start API server" });
    try {
      if (app) await app.close();
      await appContext.db.closeDb();
    } catch (cleanupErr) {
      log.error({ err: cleanupErr, msg: "API server cleanup failed" });
    }
    await options.shutdownObservability?.();
    process.exit(1);
  }
};
