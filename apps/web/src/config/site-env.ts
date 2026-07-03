/**
 * Pure resolver for the marketing site's public configuration. Imported by both the
 * Vite config (Node) and the app bundle, so it must not touch `import.meta.env`
 * directly — callers pass the relevant env map in. See `site.ts` for the app-facing
 * `SITE` constant.
 */

export type SiteConfig = {
  /** Brand name. */
  name: string;
  /** Apex marketing origin (no trailing slash). All canonical URLs derive from this. */
  url: string;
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

/** Google Tag Manager container id format (`GTM-XXXXXXX`). */
export const GTM_ID_PATTERN = /^GTM-[A-Z0-9]+$/;

const resolveGtmId = (value: string | undefined): string | null =>
  value && GTM_ID_PATTERN.test(value) ? value : null;

/** Build the site config from a raw env map (PUBLIC_* keys). */
export function resolveSiteConfig(env: RawEnv): SiteConfig {
  return {
    name: "Runsheet",
    url: stripTrailingSlash(env.PUBLIC_SITE_URL ?? DEFAULT_URL),
    ogImage: "/og/runsheet-og.png",
    gtmId: resolveGtmId(env.PUBLIC_GTM_ID),
    cookieConsentEnabled: env.PUBLIC_COOKIE_CONSENT_ENABLED === "true",
  };
}
