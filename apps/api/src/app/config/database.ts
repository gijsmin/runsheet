import {
  type ConfigContext,
  databaseUrlField,
  type InferFields,
  requireInProduction,
} from "@runsheet/config";
import { z } from "@runsheet/validation";

export const databaseFields = {
  ...databaseUrlField,
  DATABASE_POOL_MAX: z.coerce.number().int().positive().optional(),
  DATABASE_IDLE_TIMEOUT_S: z.coerce.number().int().nonnegative().optional(),
  DATABASE_CONNECT_TIMEOUT_S: z.coerce.number().int().positive().optional(),
  DATABASE_STATEMENT_TIMEOUT_MS: z.coerce.number().int().positive().optional(),
};

/** Postgres connection string plus optional pool tuning; URL required in production. */
export function buildDatabase(
  env: InferFields<typeof databaseFields>,
  ctx: ConfigContext,
) {
  requireInProduction(ctx, "DATABASE_URL", env.DATABASE_URL);
  return {
    DATABASE_URL: env.DATABASE_URL,
    databasePool: {
      max: env.DATABASE_POOL_MAX,
      idleTimeoutSeconds: env.DATABASE_IDLE_TIMEOUT_S,
      connectTimeoutSeconds: env.DATABASE_CONNECT_TIMEOUT_S,
      statementTimeoutMs: env.DATABASE_STATEMENT_TIMEOUT_MS,
    },
  };
}
