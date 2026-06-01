import { resolveSiteConfig } from "./site-env";

/**
 * App-facing site config, resolved once from the build-time PUBLIC_* env. This is the
 * single source of truth for brand + domain across the marketing site — switching
 * environments (or rebranding runsheet.events <-> runsheet.events) is a config change,
 * never a code change.
 */
export const SITE = resolveSiteConfig(
  import.meta.env as unknown as Record<string, string | undefined>,
);

export type { SiteConfig, SiteEnv } from "./site-env";
