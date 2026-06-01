import type { InferFields } from "@runsheet/config";
import { z } from "@runsheet/validation";

export const serverFields = {
  HOST: z.string().trim().min(1).default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(3000),
};

/** HTTP server bind address. */
export function buildServer(env: InferFields<typeof serverFields>) {
  return { HOST: env.HOST, port: env.PORT };
}
