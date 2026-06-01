import {
  type ConfigContext,
  type InferFields,
  optionalNonEmptyString,
  requireAllInProduction,
} from "@runsheet/config";
import { z } from "@runsheet/validation";

export const storageFields = {
  S3_ENDPOINT: optionalNonEmptyString,
  S3_REGION: z.string().trim().min(1).default("auto"),
  S3_BUCKET: optionalNonEmptyString,
  S3_ACCESS_KEY_ID: optionalNonEmptyString,
  S3_SECRET_ACCESS_KEY: optionalNonEmptyString,
  S3_FORCE_PATH_STYLE: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
};

type StorageEnv = InferFields<typeof storageFields>;

/** S3-compatible object storage config. */
export function buildStorage(env: StorageEnv, ctx: ConfigContext) {
  requireAllInProduction(
    ctx,
    [
      ["S3_BUCKET", env.S3_BUCKET],
      ["S3_ACCESS_KEY_ID", env.S3_ACCESS_KEY_ID],
      ["S3_SECRET_ACCESS_KEY", env.S3_SECRET_ACCESS_KEY],
    ],
    (key) => `${key} must be set to a non-empty value in production`,
  );
  return {
    storage: {
      provider: "s3" as const,
      endpoint: env.S3_ENDPOINT,
      region: env.S3_REGION,
      bucket: env.S3_BUCKET ?? null,
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
      forcePathStyle: env.S3_FORCE_PATH_STYLE,
      isConfigured: Boolean(
        env.S3_BUCKET && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY,
      ),
    },
  };
}
