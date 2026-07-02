import type { ConfigContext, InferFields } from "@runsheet/config";
import { z } from "@runsheet/validation";
import { isLoopbackHostname, parseOrigin } from "./url";

export const DEFAULT_DASHBOARD_ORIGIN = "http://localhost:3300";
// CORS-allowed origins for the public, non-credentialed external surfaces
// (`apps/external`: briefings now, partner portals / forms later). Kept separate
// from `DASHBOARD_ORIGIN` so dashboard CORS is never broadened by the external app.
const DEFAULT_EXTERNAL_ORIGIN = "http://localhost:3401";

const originListField = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  );

export const dashboardFields = { DASHBOARD_ORIGIN: originListField };
export const externalFields = { EXTERNAL_ORIGIN: originListField };

/**
 * Validates and resolves a comma-separated origin-list env var: production
 * requires at least one public http(s) origin; dev/test falls back to
 * `defaultOrigin` when unset.
 */
const buildOriginList = (
  key: "DASHBOARD_ORIGIN" | "EXTERNAL_ORIGIN",
  values: string[],
  defaultOrigin: string,
  ctx: ConfigContext,
): string[] => {
  if (ctx.isProduction && values.length === 0) {
    ctx.addIssue(
      `${key} must be set to at least one public http(s) origin in production`,
      key,
    );
  }
  for (const origin of values) {
    const url = parseOrigin(origin);
    if (!url) {
      ctx.addIssue(`${key} must contain valid http(s) origins`, key);
      continue;
    }
    if (ctx.isProduction && isLoopbackHostname(url.hostname)) {
      ctx.addIssue(
        `${key} must be set to at least one public http(s) origin in production`,
        key,
      );
    }
  }
  const origins =
    values.length > 0 ? values : ctx.isProduction ? [] : [defaultOrigin];
  return origins.map((origin) => parseOrigin(origin)?.origin ?? origin);
};

/** CORS-allowed dashboard origins. */
export function buildDashboard(
  env: InferFields<typeof dashboardFields>,
  ctx: ConfigContext,
) {
  return {
    dashboardOrigins: buildOriginList(
      "DASHBOARD_ORIGIN",
      env.DASHBOARD_ORIGIN,
      DEFAULT_DASHBOARD_ORIGIN,
      ctx,
    ),
  };
}

/** CORS-allowed origins for the external app surfaces (briefing resolve, etc.). */
export function buildExternal(
  env: InferFields<typeof externalFields>,
  ctx: ConfigContext,
) {
  return {
    externalOrigins: buildOriginList(
      "EXTERNAL_ORIGIN",
      env.EXTERNAL_ORIGIN,
      DEFAULT_EXTERNAL_ORIGIN,
      ctx,
    ),
  };
}
