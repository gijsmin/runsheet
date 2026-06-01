import type { ConfigContext, InferFields } from "@runsheet/config";
import { z } from "@runsheet/validation";
import { isLoopbackHostname, parseOrigin } from "./url";

export const DEFAULT_DASHBOARD_ORIGIN = "http://localhost:3300";

export const dashboardFields = {
  DASHBOARD_ORIGIN: z
    .string()
    .default("")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
};

const validateDashboardOrigins = (
  values: string[],
  ctx: ConfigContext,
): void => {
  const origins = values.length > 0 ? values : [];
  if (ctx.isProduction && origins.length === 0) {
    ctx.addIssue(
      "DASHBOARD_ORIGIN must be set to at least one public http(s) origin in production",
      "DASHBOARD_ORIGIN",
    );
    return;
  }

  for (const origin of origins) {
    const url = parseOrigin(origin);
    if (!url) {
      ctx.addIssue(
        "DASHBOARD_ORIGIN must contain valid http(s) origins",
        "DASHBOARD_ORIGIN",
      );
      continue;
    }
    if (ctx.isProduction && isLoopbackHostname(url.hostname)) {
      ctx.addIssue(
        "DASHBOARD_ORIGIN must be set to at least one public http(s) origin in production",
        "DASHBOARD_ORIGIN",
      );
    }
  }
};

const resolveDashboardOrigins = (
  values: string[],
  isProduction: boolean,
): string[] => {
  const origins =
    values.length > 0 ? values : isProduction ? [] : [DEFAULT_DASHBOARD_ORIGIN];
  return origins.map((origin) => parseOrigin(origin)?.origin ?? origin);
};

/** CORS-allowed dashboard origins. */
export function buildDashboard(
  env: InferFields<typeof dashboardFields>,
  ctx: ConfigContext,
) {
  validateDashboardOrigins(env.DASHBOARD_ORIGIN, ctx);
  return {
    dashboardOrigins: resolveDashboardOrigins(
      env.DASHBOARD_ORIGIN,
      ctx.isProduction,
    ),
  };
}
