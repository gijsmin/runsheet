import type { ConfigContext, InferFields } from "@runsheet/config";
import { z } from "@runsheet/validation";
import { isLoopbackHostname, parseOrigin } from "./url";

// CORS-allowed origins for the public, non-credentialed external surfaces
// (`apps/external`: briefings now, partner portals / forms later). Kept separate
// from `DASHBOARD_ORIGIN` so dashboard CORS is never broadened by the external app.
export const DEFAULT_EXTERNAL_ORIGIN = "http://localhost:3401";

export const externalFields = {
  EXTERNAL_ORIGIN: z
    .string()
    .default("")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
};

const validateExternalOrigins = (
  values: string[],
  ctx: ConfigContext,
): void => {
  const origins = values.length > 0 ? values : [];
  if (ctx.isProduction && origins.length === 0) {
    ctx.addIssue(
      "EXTERNAL_ORIGIN must be set to at least one public http(s) origin in production",
      "EXTERNAL_ORIGIN",
    );
    return;
  }

  for (const origin of origins) {
    const url = parseOrigin(origin);
    if (!url) {
      ctx.addIssue(
        "EXTERNAL_ORIGIN must contain valid http(s) origins",
        "EXTERNAL_ORIGIN",
      );
      continue;
    }
    if (ctx.isProduction && isLoopbackHostname(url.hostname)) {
      ctx.addIssue(
        "EXTERNAL_ORIGIN must be set to at least one public http(s) origin in production",
        "EXTERNAL_ORIGIN",
      );
    }
  }
};

const resolveExternalOrigins = (
  values: string[],
  isProduction: boolean,
): string[] => {
  const origins =
    values.length > 0 ? values : isProduction ? [] : [DEFAULT_EXTERNAL_ORIGIN];
  return origins.map((origin) => parseOrigin(origin)?.origin ?? origin);
};

/** CORS-allowed origins for the external app surfaces (briefing resolve, etc.). */
export function buildExternal(
  env: InferFields<typeof externalFields>,
  ctx: ConfigContext,
) {
  validateExternalOrigins(env.EXTERNAL_ORIGIN, ctx);
  return {
    externalOrigins: resolveExternalOrigins(
      env.EXTERNAL_ORIGIN,
      ctx.isProduction,
    ),
  };
}
