import { z } from "@runsheet/validation";
import type { FastifyPluginAsync } from "fastify";
import { env } from "@/app/config";
import { responseSchemas } from "./schemas";

// Public API info for `GET /`. Deliberately minimal: no DB status, runtime
// version, commit SHA, or infra detail. `version` appears only when CI injected
// a public build version (APP_VERSION); otherwise it is omitted.
const rootResponseSchema = z
  .object({
    name: z.literal("Runsheet API"),
    status: z.literal("ok"),
    environment: z.enum(["development", "production", "test"]),
    version: z.string().optional(),
    health: z.literal("/health"),
  })
  .strict();

type RootResponse = z.infer<typeof rootResponseSchema>;

export const rootRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    "/",
    {
      schema: {
        response: responseSchemas({ 200: rootResponseSchema }),
      },
    },
    async (): Promise<RootResponse> => ({
      name: "Runsheet API",
      status: "ok",
      environment: env.NODE_ENV,
      ...(env.appVersion ? { version: env.appVersion } : {}),
      health: "/health",
    }),
  );
};
