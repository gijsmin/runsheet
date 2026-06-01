import { z } from "@runsheet/validation";
import type { FastifyPluginAsync } from "fastify";
import { responseSchemas } from "./schemas";

const healthResponseSchema = z
  .object({
    status: z.literal("ok"),
  })
  .strict();

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    "/health",
    {
      schema: {
        response: responseSchemas({ 200: healthResponseSchema }),
      },
    },
    async () => ({ status: "ok" }),
  );
};
