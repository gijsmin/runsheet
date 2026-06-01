import type { InferFields, observabilityFields } from "@runsheet/config";
import { resolveObservabilityOptions } from "@runsheet/observability";

/** Maps the shared observability env fields into worker observability options. */
export function buildObservability(
  env: InferFields<typeof observabilityFields>,
) {
  return resolveObservabilityOptions({ env, serviceName: "worker" });
}
