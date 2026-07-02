import type {
  coreFields,
  InferFields,
  observabilityFields,
} from "@runsheet/config";
import { resolveObservabilityOptions } from "@runsheet/observability";

type ObservabilityConfigEnv = InferFields<typeof observabilityFields> &
  Pick<InferFields<typeof coreFields>, "APP_VERSION">;

/** Maps the shared observability env fields into worker observability options. */
export function buildObservability(env: ObservabilityConfigEnv) {
  return resolveObservabilityOptions({
    env,
    serviceName: "worker",
    serviceVersion: env.APP_VERSION,
  });
}
