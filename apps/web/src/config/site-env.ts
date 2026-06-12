/**
 * Pure resolver for the marketing site's public configuration. Imported by both the
 * Vite config (Node) and the app bundle, so it must not touch `import.meta.env`
 * directly — callers pass the relevant env map in. See `site.ts` for the app-facing
 * `SITE` constant.
 */

type SiteEnv = "dev" | "prod";

export type SiteConfig = {
  /** Deployment environment, used for non-SEO environment display or diagnostics. */
  env: SiteEnv;
  /** Brand name. */
  name: string;
  /** Apex marketing origin (no trailing slash). All canonical URLs derive from this. */
  url: string;
  /** Default (English) meta description; localized copy lives in the i18n dictionary. */
  description: string;
  /** Default Open Graph image path, resolved against `url`. */
  ogImage: string;
  /** Optional public Google Tag Manager container id. */
  gtmId: string | null;
  /** Enables the cookie consent banner and localStorage consent gate. */
  cookieConsentEnabled: boolean;
};

type RawEnv = Record<string, string | undefined>;

/** Safe default origin for local/dev builds when no public site URL is configured. */
const DEFAULT_URL = "https://runsheet.events";

const stripTrailingSlash = (value: string): string => value.replace(/\/+$/, "");

const resolveGtmId = (value: string | undefined): string | null =>
  value && /^GTM-[A-Z0-9]+$/.test(value) ? value : null;

const resolveBooleanFlag = (value: string | undefined): boolean =>
  value === "true";

/** Build the site config from a raw env map (PUBLIC_* keys). */
export function resolveSiteConfig(env: RawEnv): SiteConfig {
  const siteEnv: SiteEnv = env.PUBLIC_SITE_ENV === "prod" ? "prod" : "dev";

  return {
    env: siteEnv,
    name: "Runsheet",
    url: stripTrailingSlash(env.PUBLIC_SITE_URL ?? DEFAULT_URL),
    description:
      "Runsheet brings guestlists, attendees, partner orders, item allocation, approvals, briefings, and check-in into one workspace for event teams.",
    ogImage: "/og/runsheet-og.png",
    gtmId: resolveGtmId(env.PUBLIC_GTM_ID),
    cookieConsentEnabled: resolveBooleanFlag(
      env.PUBLIC_COOKIE_CONSENT_ENABLED,
    ),
  };
}
