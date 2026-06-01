import { z } from "@runsheet/validation";
import { sql } from "drizzle-orm";
import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { responseSchemas } from "./schemas";

export type ReadinessRoutesOptions = {
  appContext: AppContext;
};

const readinessOkResponseSchema = z
  .object({
    status: z.literal("ok"),
    checks: z
      .object({
        db: z.enum(["ok", "skipped"]),
      })
      .strict(),
  })
  .strict();

const readinessDegradedResponseSchema = z
  .object({
    status: z.literal("degraded"),
    checks: z
      .object({
        db: z.enum(["unconfigured", "unreachable"]),
      })
      .strict(),
  })
  .strict();

export const readinessRoutes: FastifyPluginAsync<
  ReadinessRoutesOptions
> = async (app, { appContext }) => {
  app.get(
    "/readiness",
    {
      schema: {
        response: responseSchemas({
          200: readinessOkResponseSchema,
          503: readinessDegradedResponseSchema,
        }),
      },
    },
    async (_request, reply) => {
      if (!appContext.db.isConfigured) {
        if (env.isProduction) {
          return reply
            .code(503)
            .send({ status: "degraded", checks: { db: "unconfigured" } });
        }
        return reply.send({
          status: "ok",
          checks: { db: "skipped" },
        });
      }
      try {
        await appContext.db.getDb().execute(sql`select 1`);
        return reply.send({ status: "ok", checks: { db: "ok" } });
      } catch (err) {
        app.log.error({ err, msg: "readiness.db_unreachable" });
        return reply
          .code(503)
          .send({ status: "degraded", checks: { db: "unreachable" } });
      }
    },
  );
};
