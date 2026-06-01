import {
  type ConfigContext,
  type InferFields,
  optionalNonEmptyString,
} from "@runsheet/config";
import { z } from "@runsheet/validation";

export const pubsubFields = {
  PUBSUB_PROVIDER: z.enum(["gcp", "in-memory"]).optional(),
  GCP_PROJECT_ID: optionalNonEmptyString,
};

type PubsubEnv = InferFields<typeof pubsubFields>;

/**
 * Pub/Sub publisher config. `GOOGLE_CLOUD_PROJECT` (owned by the observability
 * fields) is the fallback project id, so it is passed in explicitly.
 */
export function buildPubsub(
  env: PubsubEnv,
  ctx: ConfigContext,
  opts: { googleCloudProject: string | undefined },
) {
  const projectId = env.GCP_PROJECT_ID ?? opts.googleCloudProject;
  if (env.PUBSUB_PROVIDER === "gcp" && !projectId) {
    ctx.addIssue(
      "GCP_PROJECT_ID (or GOOGLE_CLOUD_PROJECT) must be set when PUBSUB_PROVIDER is 'gcp'",
      "GCP_PROJECT_ID",
    );
  }

  // Default to the in-memory provider unless GCP is explicitly configured, so
  // dev/test never reach GCP and the additive publish is a no-op there. The
  // shape matches `CreatePublisherConfig` so `lib/pubsub` can pass it through.
  const provider = env.PUBSUB_PROVIDER ?? "in-memory";
  const pubsub =
    provider === "gcp" && projectId
      ? { provider: "gcp" as const, gcp: { projectId } }
      : { provider: "in-memory" as const };

  return { pubsub };
}
