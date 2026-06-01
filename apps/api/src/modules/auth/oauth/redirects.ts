import { env } from "@/app/config";
import { assertNever } from "@/core/assert-never";
import type { OAuthIntent } from "./types";

const DASHBOARD_FALLBACK_ORIGIN = "http://localhost:3300";

export const dashboardOrigin = (): string =>
  env.dashboardOrigins[0] ?? DASHBOARD_FALLBACK_ORIGIN;

export const sanitizeRedirectPath = (
  value: string | null | undefined,
): string | null => {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  try {
    const url = new URL(value, dashboardOrigin());
    if (url.origin !== dashboardOrigin()) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
};

export const buildDashboardRedirect = (
  path: string | null | undefined,
): string => new URL(path ?? "/", dashboardOrigin()).toString();

export const buildOAuthFailureRedirect = (
  reason: "unavailable" | "failed" = "failed",
  next?: string | null | undefined,
): string => {
  const url = new URL("/oauth-error", dashboardOrigin());
  url.searchParams.set("reason", reason);
  const safeNext = sanitizeRedirectPath(next);
  if (safeNext) url.searchParams.set("next", safeNext);
  return url.toString();
};

export const defaultSuccessPathForIntent = (intent: OAuthIntent): string => {
  switch (intent) {
    case "sign_in":
      return "/";
    case "link":
      return "/workspaces?account=google";
    case "invitation_accept":
      return "/";
    default:
      return assertNever(intent, "OAuth success redirect intent");
  }
};
