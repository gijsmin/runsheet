import type { InferFields, observabilityFields } from "@runsheet/config";
import { resolveObservabilityOptions } from "@runsheet/observability";

/** Maps the shared observability env fields into API observability options. */
export function buildObservability(
  env: InferFields<typeof observabilityFields>,
) {
  return resolveObservabilityOptions({ env, serviceName: "api" });
}
