import { type InferFields, optionalNonEmptyString } from "@runsheet/config";
import { z } from "@runsheet/validation";

export const pubsubPushFields = {
  PUBSUB_GCP_PUSH_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  PUBSUB_GCP_PUSH_PATH: z
    .string()
    .trim()
    .min(1)
    .default("/internal/pubsub/gcp"),
  PUBSUB_GCP_PUSH_PORT: z.coerce.number().int().positive().default(3100),
  PUBSUB_GCP_PUSH_HOST: z.string().trim().min(1).default("0.0.0.0"),
  PUBSUB_GCP_PUSH_TOKEN: optionalNonEmptyString,
};

/** Pub/Sub GCP push-delivery receiver endpoint. */
export function buildPubsubPush(env: InferFields<typeof pubsubPushFields>) {
  return {
    pubsubPush: {
      enabled: env.PUBSUB_GCP_PUSH_ENABLED,
      path: env.PUBSUB_GCP_PUSH_PATH,
      port: env.PUBSUB_GCP_PUSH_PORT,
      host: env.PUBSUB_GCP_PUSH_HOST,
      token: env.PUBSUB_GCP_PUSH_TOKEN ?? null,
    },
  };
}
