import type { InferFields } from "@runsheet/config";
import { z } from "@runsheet/validation";

export const healthFields = {
  WORKER_HEALTH_ENABLED: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
  WORKER_HEALTH_PORT: z.coerce.number().int().positive().default(3001),
  WORKER_HEALTH_HOST: z.string().trim().min(1).default("0.0.0.0"),
};

/** Worker health-check HTTP endpoint. */
export function buildHealth(env: InferFields<typeof healthFields>) {
  return {
    health: {
      enabled: env.WORKER_HEALTH_ENABLED,
      port: env.WORKER_HEALTH_PORT,
      host: env.WORKER_HEALTH_HOST,
    },
  };
}
